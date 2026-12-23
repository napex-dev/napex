// Interpreter: compiling operators — binary and unary operators, and conditions, which need no Boolean value of their own.

import type * as A from '@napex/parser';
import { NotImplementedError, boolean, integer, isShortAndLongId, sameSecond, string, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { bitwiseNot } from '../bitwise.ts';
import { compileExpr, type Interpreter } from '../interpreter.ts';
import { binary, isNumber, negate } from '../ops.ts';
import type { Build, Code, Test } from './compiled.ts';
import { convert } from './convert.ts';
import { after, chainProbe, probeOf } from './probes.ts';
import { placeCode } from './compile-assign.ts';
import { arith, equals, truthy } from './operators.ts';
import { declaredTypeOf, staticType } from './static-types.ts';

const COMPARISONS = new Set<A.BinaryOp>(['==', '!=', '===', '!==', '<', '<=', '>', '>=']);

/** An expression used as a condition. `loc`: the statement or operator that asks, where a null condition is an error. */
export function testCode(b: Build, e: A.Expr, loc: A.Loc): Test {
  // In a census run each expression goes on past its own Gaps, so none is merged into the one around it.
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
    rt.here = loc;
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
      rt.here = e.loc;
      // Two null strings concatenate as `nullnull` (case strings/021).
      if (x === null && y === null && eitherIsString(rt, b, e, f.owner)) return string('nullnull');
      return arith(rt, '+', x, y);
    };
  }
  if (op === '-') {
    return (rt, f) => {
      const x = left(rt, f);
      const y = right(rt, f);
      if (x !== null && y !== null && x.t === 'Integer' && y.t === 'Integer') return integer(x.v - y.v);
      rt.here = e.loc;
      return binary('-', x, y);
    };
  }
  const plain = op as Exclude<A.BinaryOp, '&&' | '||' | '??'>;
  return (rt, f) => {
    const x = left(rt, f);
    const y = right(rt, f);
    rt.here = e.loc;
    return binary(plain, x, y);
  };
}

const eitherIsString = (rt: Interpreter, b: Build, e: A.BinaryExpr, owner: UserClass | undefined): boolean =>
  [e.left, e.right].some((side) => staticType(rt, side, owner, b)?.toLowerCase().replace(/^system\./, '') === 'string');

/** `a ?? b`: the right side runs only when needed and takes the left side's type: `Double x = null; x ?? 1` is 1.0 (cases ops/002, 004). */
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
    rt.here = e.loc;
    const type = staticType(rt, l, f.owner, b) ?? at?.type.name;
    if (type === undefined && isNumber(other)) throw new NotImplementedError('?? with a number on the right of an expression whose static type is unknown', e.loc);
    return type ? convert(rt, other, type) : other;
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
        rt.here = e.loc;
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
        rt.here = e.loc;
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
    rt.here = e.loc;
    // Two null strings compare equal for <= and >=. Null numbers and dates never do (ops/102-103).
    const stringNulls = x === null && y === null && (op === '<=' || op === '>=') && eitherIsString(rt, b, e, f.owner);
    return (binary(op, x, y, stringNulls) as { v: boolean }).v;
  };
}

/**
 * An Id against the 15-character text of it compares as Ids, and so does anything held as an Object (cases sobjects/053, types/192);
 * a String against that text does not. Undefined when neither side is that pair.
 */
function idEquals(rt: Interpreter, b: Build, e: A.BinaryExpr, x: Value, y: Value, owner: UserClass | undefined): boolean | undefined {
  if (x?.t !== 'String' || y?.t !== 'String' || x.v.length === y.v.length || !isShortAndLongId(x.v, y.v)) return undefined;
  const types = [declaredTypeOf(rt, e.left, owner, b), declaredTypeOf(rt, e.right, owner, b)];
  if (types.some((t) => t === 'id' || t === 'object')) return true;
  if (types.includes(undefined)) throw new NotImplementedError('== between an Id and a 15-character text of unknown static types', e.loc);
  return false;
}

/** Two Datetimes held as an Object compare to the second, by their equals (case dates/116). Undefined when neither side is declared one. */
function boxedDatetimeEquals(rt: Interpreter, b: Build, e: A.BinaryExpr, x: Value, y: Value, owner: UserClass | undefined): boolean | undefined {
  if (x?.t !== 'Ref' || y?.t !== 'Ref') return undefined;
  const same = sameSecond(x, y);
  if (same === undefined || ![e.left, e.right].some((side) => declaredTypeOf(rt, side, owner, b) === 'object')) return undefined;
  return same;
}

export function unaryCode(b: Build, e: A.UnaryExpr): Code {
  if (e.op === '!') {
    const test = after(testCode(b, e.operand, e.loc), probeOf(b, e));
    return (rt, f) => boolean(!test(rt, f));
  }
  const operand = compileExpr(b, e.operand);
  // Unary plus is the value itself, null too: `'a' + + s` reads `anull` (case ops/183).
  if (e.op === '+') return operand;
  const apply = e.op === '-' ? negate : bitwiseNot;
  return (rt, f) => {
    const v = operand(rt, f);
    rt.here = e.loc;
    return apply(v);
  };
}
