// Interpreter: compiling operators — binary and unary operators, and conditions, which need no Boolean value of their own.

import type { Run, Code, Test } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { NotImplementedError, boolean, integer, isShortAndLongId, sameSecond, string, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { bitwiseNot } from '../operators/bitwise.ts';
import { compileExpr } from './compile.ts';
import { binary, isNumber, negate } from '../operators/ops.ts';
import type { Build } from '../program/scope.ts';
import { convert } from '../types/convert.ts';
import { after, chainProbe, probeOf } from '../coverage/probes.ts';
import { placeCode } from './compile-assign.ts';
import { arith, equals, truthy } from '../operators/value-semantics.ts';
import { declaredTypeOf, staticType } from '../types/static-types.ts';

const COMPARISONS = new Set<A.BinaryOp>(['==', '!=', '===', '!==', '<', '<=', '>', '>=']);

export function testCode(b: Build, e: A.Expr, loc: A.Loc): Test {
  if (!b.census) {
    if (e.kind === 'Binary' && COMPARISONS.has(e.op)) return comparison(b, e);
    if (e.kind === 'Binary' && (e.op === '&&' || e.op === '||')) return logical(b, e);
    if (e.kind === 'Unary' && e.op === '!') {
      const operand = after(testCode(b, e.operand, e.loc), probeOf(b, e));
      return (rt, f) => !operand(rt, f);
    }
  }
  const code = compileExpr(b, e);
  return (rt, f) => {
    const v = code(rt, f);
    if (v !== null && v.t === 'Boolean') return v.v;
    rt.at(loc);
    return truthy(rt, v);
  };
}

function logical(b: Build, e: A.BinaryExpr): Test {
  const left = testCode(b, e.left, e.loc);
  const right = testCode(b, e.right, e.loc);
  return e.op === '&&' ? (rt, f) => left(rt, f) && right(rt, f) : (rt, f) => left(rt, f) || right(rt, f);
}

export function binaryCode(b: Build, e: A.BinaryExpr): Code {
  const { op } = e;
  if (op === '&&' || op === '||' || COMPARISONS.has(op)) {
    const test = op === '&&' || op === '||' ? logical(b, e) : comparison(b, e);
    return (rt, f) => boolean(test(rt, f));
  }
  if (op === '??') return coalesce(b, e);
  const left = compileExpr(b, e.left);
  const right = compileExpr(b, e.right);
  if (op === '+') {
    return (rt, f) => {
      const x = left(rt, f);
      const y = right(rt, f);
      if (x !== null && y !== null) {
        if (x.t === 'String' && y.t === 'String') return string(x.v + y.v);
        if (x.t === 'Integer' && y.t === 'Integer') return integer(x.v + y.v);
      }
      rt.at(e.loc);
      if (x === null && y === null && eitherIsString(rt, b, e, f.owner)) return string('nullnull');
      return arith(rt, '+', x, y);
    };
  }
  if (op === '-') {
    return (rt, f) => {
      const x = left(rt, f);
      const y = right(rt, f);
      if (x !== null && y !== null && x.t === 'Integer' && y.t === 'Integer') return integer(x.v - y.v);
      rt.at(e.loc);
      return binary('-', x, y);
    };
  }
  const plain = op as Exclude<A.BinaryOp, '&&' | '||' | '??'>;
  return (rt, f) => {
    const x = left(rt, f);
    const y = right(rt, f);
    rt.at(e.loc);
    return binary(plain, x, y);
  };
}

const eitherIsString = (rt: Run, b: Build, e: A.BinaryExpr, owner: UserClass | undefined): boolean =>
  [e.left, e.right].some((side) => staticType(rt.program, side, owner, b, rt.scriptFrame)?.toLowerCase().replace(/^system\./, '') === 'string');

function coalesce(b: Build, e: A.BinaryExpr): Code {
  const l = e.left;
  const place = l.kind === 'Name' || l.kind === 'Dot' || l.kind === 'Index' ? after(placeCode(b, l, l.loc), chainProbe(b, l)) : undefined;
  const value = place ? undefined : compileExpr(b, l);
  const right = compileExpr(b, e.right);
  return (rt, f) => {
    const at = place?.(rt, f);
    const left = at ? at.get() : value!(rt, f);
    if (left !== null) return left;
    const other = right(rt, f);
    rt.at(e.loc);
    const type = staticType(rt.program, l, f.owner, b, rt.scriptFrame) ?? at?.type.name;
    if (type === undefined && isNumber(other)) throw new NotImplementedError('?? with a number on the right of an expression whose static type is unknown', e.loc);
    return type ? convert(rt.program, other, type) : other;
  };
}

function comparison(b: Build, e: A.BinaryExpr): Test {
  const left = compileExpr(b, e.left);
  const right = compileExpr(b, e.right);
  switch (e.op) {
    case '==':
    case '!=': {
      const wanted = e.op === '==';
      return (rt, f) => {
        const x = left(rt, f);
        const y = right(rt, f);
        if (x === null || y === null) return (x === y) === wanted;
        if (x.t === y.t) {
          if (x.t === 'Integer' || x.t === 'Boolean') return (x.v === y.v) === wanted;
          if (x.t === 'String' && x.v === y.v) return wanted;
        }
        rt.at(e.loc);
        return (idEquals(rt, b, e, x, y, f.owner) ?? boxedDatetimeEquals(rt, b, e, x, y, f.owner) ?? equals(rt, x, y)) === wanted;
      };
    }
    case '<':
      return ordered(b, e, left, right, (x, y) => x < y);
    case '<=':
      return ordered(b, e, left, right, (x, y) => x <= y);
    case '>':
      return ordered(b, e, left, right, (x, y) => x > y);
    case '>=':
      return ordered(b, e, left, right, (x, y) => x >= y);
    default: {
      const op = e.op as '===' | '!==';
      return (rt, f) => {
        const x = left(rt, f);
        const y = right(rt, f);
        rt.at(e.loc);
        return (binary(op, x, y) as { v: boolean }).v;
      };
    }
  }
}

function ordered(b: Build, e: A.BinaryExpr, left: Code, right: Code, holds: (x: number, y: number) => boolean): Test {
  const op = e.op as '<' | '<=' | '>' | '>=';
  return (rt, f) => {
    const x = left(rt, f);
    const y = right(rt, f);
    if (x !== null && y !== null && x.t === 'Integer' && y.t === 'Integer') return holds(x.v, y.v);
    rt.at(e.loc);
    const stringNulls = x === null && y === null && (op === '<=' || op === '>=') && eitherIsString(rt, b, e, f.owner);
    return (binary(op, x, y, stringNulls) as { v: boolean }).v;
  };
}

function idEquals(rt: Run, b: Build, e: A.BinaryExpr, x: Value, y: Value, owner: UserClass | undefined): boolean | undefined {
  if (x?.t !== 'String' || y?.t !== 'String' || x.v.length === y.v.length || !isShortAndLongId(x.v, y.v)) return undefined;
  const types = [declaredTypeOf(rt.program, e.left, owner, b, rt.scriptFrame), declaredTypeOf(rt.program, e.right, owner, b, rt.scriptFrame)];
  if (types.some((t) => t === 'id' || t === 'object')) return true;
  if (types.includes(undefined)) throw new NotImplementedError('== between an Id and a 15-character text of unknown static types', e.loc);
  return false;
}

function boxedDatetimeEquals(rt: Run, b: Build, e: A.BinaryExpr, x: Value, y: Value, owner: UserClass | undefined): boolean | undefined {
  if (x?.t !== 'Ref' || y?.t !== 'Ref') return undefined;
  const same = sameSecond(x, y);
  if (same === undefined || ![e.left, e.right].some((side) => declaredTypeOf(rt.program, side, owner, b, rt.scriptFrame) === 'object')) return undefined;
  return same;
}

export function unaryCode(b: Build, e: A.UnaryExpr): Code {
  if (e.op === '!') {
    const test = after(testCode(b, e.operand, e.loc), probeOf(b, e));
    return (rt, f) => boolean(!test(rt, f));
  }
  const operand = compileExpr(b, e.operand);
  if (e.op === '+') return operand;
  const apply = e.op === '-' ? negate : bitwiseNot;
  return (rt, f) => {
    const v = operand(rt, f);
    rt.at(e.loc);
    return apply(v);
  };
}
