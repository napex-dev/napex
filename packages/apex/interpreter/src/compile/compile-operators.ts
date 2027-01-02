// Interpreter: compiling operators — binary and unary operators, and conditions, which need no Boolean value of their own.

import type { Run, Code, Test } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { NotImplementedError, boolean, idFromText, idsBesideTexts, integer, isIdText, readAsIds, isShortAndLongId, sameBoxed, string, sobjectOf, toApexString, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { bitwiseNot } from '../operators/bitwise.ts';
import { compileExpr } from './compile.ts';
import { binary, isNumber, negate } from '../operators/ops.ts';
import type { Build } from '../program/scope.ts';
import { convert } from '../types/convert.ts';
import { sobjectType } from '../program/classes.ts';
import { foundNoRow, onlyRow } from '../types/typing.ts';
import { after, chainProbe, probeOf } from '../coverage/probes.ts';
import { placeCode } from './compile-assign.ts';
import { arith, equals, joined, numberObjectEquals, truthy } from '../operators/value-semantics.ts';
import { declaredCollectionOf, declaredTypeOf, staticType } from '../types/static-types.ts';

type RefValue = Extract<Value, { t: 'Ref' }>;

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
        if (x.t === 'String' && y.t === 'String') return joined(rt, toApexString(x) + toApexString(y));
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
    if (left?.t === 'Ref' && left.v.queryResult) {
      const rows = foundNoRow(left) ? right(rt, f) : left;
      rt.at(e.loc);
      const joined = staticType(rt.program, e, f.owner, b, rt.scriptFrame);
      return joined ? joinedRows(rt, rows, joined, e.loc) : rows;
    }
    if (at?.childRows && left?.t === 'Ref' && (left.v.native as { items: Value[] }).items.length === 0) throw new NotImplementedError('?? on a child relationship without rows', e.loc);
    if (left !== null) return left;
    const other = right(rt, f);
    rt.at(e.loc);
    const type = staticType(rt.program, l, f.owner, b, rt.scriptFrame) ?? at?.type.name;
    if (type === undefined && isNumber(other)) throw new NotImplementedError('?? with a number on the right of an expression whose static type is unknown', e.loc);
    return type ? joinedRows(rt, other, type, e.loc) : other;
  };
}

function joinedRows(rt: Run, v: Value, type: string, loc: A.Loc): Value {
  const described = sobjectType(rt.program, type);
  if (v?.t !== 'Ref' || v.v.type.name !== 'List' || (!described && type.toLowerCase() !== 'sobject')) return convert(rt.program, v, type);
  const row = onlyRow(v.v);
  const found = row?.t === 'Ref' ? sobjectOf(row.v)?.describe.name : undefined;
  if (described && found && found !== described.name) throw new NotImplementedError(`?? of a query that finds ${found} beside ${described.name}`, loc);
  return row;
}

function comparison(b: Build, e: A.BinaryExpr): Test {
  const left = compileExpr(b, e.left);
  const right = compileExpr(b, e.right);
  switch (e.op) {
    case '==':
    case '!=': {
      const wanted = e.op === '==';
      let side: TextSide | undefined;
      const textSide = (rt: Run, owner: UserClass | undefined) => (side ??= textSideOf(rt, b, e, owner));
      let collections: Collections | undefined;
      const idCollections = (rt: Run, owner: UserClass | undefined) => (collections ??= collectionsOf(rt, b, e, owner));
      return (rt, f) => {
        const x = left(rt, f);
        const y = right(rt, f);
        if (x === null || y === null) {
          const other = x ?? y;
          if (other?.t === 'String' && !other.id && textSide(rt, f.owner) !== 'neither' && !isIdText(other.v)) {
            const side = textSide(rt, f.owner);
            rt.at(e.loc);
            const [operand, text] = x === null ? [e.right, side === 'right'] : [e.left, side === 'left'];
            if (side === 'unknown' || (text && operand.kind !== 'Literal')) readAsId(side, other.v, e);
          }
          return (x === y) === wanted;
        }
        if (x.t === y.t) {
          if (x.t === 'Integer' || x.t === 'Boolean') return (x.v === y.v) === wanted;
          if (x.t === 'String' && x.v === y.v && !x.id && !(y as typeof x).id) return wanted;
        }
        rt.at(e.loc);
        if (x.t === 'Ref' && y.t === 'Ref' && idCollections(rt, f.owner) !== 'neither') readTextsAsIds(rt, idCollections(rt, f.owner), x, y, e);
        const at = x.t === 'String' && y.t === 'String' ? textSide(rt, f.owner) : 'neither';
        if (x.t === 'String' && y.t === 'String' && x.v === y.v) {
          if (at === 'left' || at === 'right') readAsId(at, x.v, e);
          return wanted;
        }
        if (at !== 'neither' && x.t === 'String' && y.t === 'String' && (x.id || y.id || !isIdText(x.v) || !isIdText(y.v))) {
          if (at === 'left') return (readAsId(at, x.v, e) === y.v) === wanted;
          if (at === 'right') return (x.v === readAsId(at, y.v, e)) === wanted;
          if (at === 'unknown' && ((x.id && !isIdText(y.v)) || (y.id && !isIdText(x.v)))) readAsId(at, '', e);
        }
        return (idEquals(rt, b, e, x, y, f.owner) ?? boxedEquals(rt, b, e, x, y, f.owner) ?? numberObjectEquals(rt, x, y) ?? equals(rt, x, y)) === wanted;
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

type TextSide = 'left' | 'right' | 'unknown' | 'neither';

function textSideOf(rt: Run, b: Build, e: A.BinaryExpr, owner: UserClass | undefined): TextSide {
  if ([e.left, e.right].some((side) => side.kind === 'Literal' && side.type === 'Null')) return 'neither';
  const [left, right] = [e.left, e.right].map((side) => declaredTypeOf(rt.program, side, owner, b, rt.scriptFrame));
  if (left === 'id' && right === 'string') return 'right';
  if (right === 'id' && left === 'string') return 'left';
  return (left === 'id' && right === undefined) || (right === 'id' && left === undefined) ? 'unknown' : 'neither';
}

function readAsId(side: TextSide, text: string, e: A.BinaryExpr): string | undefined {
  if (side === 'unknown') throw new NotImplementedError('== between an Id and a text of unknown static type that is no Id', e.loc);
  return side === 'neither' ? undefined : idFromText(text);
}

type Collections = 'list' | 'map' | 'unknown' | 'neither';

function collectionsOf(rt: Run, b: Build, e: A.BinaryExpr, owner: UserClass | undefined): Collections {
  const [left, right] = [e.left, e.right].map((side) => declaredCollectionOf(rt.program, side, owner, b, rt.scriptFrame));
  if (left === 'list<id>' && right === 'list<string>') return 'list';
  if (left === 'map<id>' && right === 'map<string>') return 'map';
  return left === undefined || right === undefined ? 'unknown' : 'neither';
}

function readTextsAsIds(rt: Run, at: Collections, x: RefValue, y: RefValue, e: A.BinaryExpr): void {
  const ctx = rt.context(e.loc);
  const found = at === 'unknown' ? idsBesideTexts(x, y)?.toLowerCase() : at;
  if (found !== 'list' && found !== 'map') return;
  const texts = found === 'list' ? ctx.items(y)! : ctx.entries(y)!.map(([, value]) => value);
  if (at !== 'unknown') return readAsIds(texts);
  if (texts.some((text) => text?.t === 'String' && text.v !== '' && !isIdText(text.v))) throw new NotImplementedError('== of Ids beside texts that are no Id, of unknown static types', e.loc);
}

function idEquals(rt: Run, b: Build, e: A.BinaryExpr, x: Value, y: Value, owner: UserClass | undefined): boolean | undefined {
  if (x?.t !== 'String' || y?.t !== 'String' || x.v.length === y.v.length || !isShortAndLongId(x.v, y.v)) return undefined;
  const types = [declaredTypeOf(rt.program, e.left, owner, b, rt.scriptFrame), declaredTypeOf(rt.program, e.right, owner, b, rt.scriptFrame)];
  if (types.includes('object')) return sameBoxed(x, y) ?? false;
  if (types.includes('id')) return true;
  if (types.includes(undefined)) throw new NotImplementedError('== between an Id and a 15-character text of unknown static types', e.loc);
  return false;
}

function boxedEquals(rt: Run, b: Build, e: A.BinaryExpr, x: Value, y: Value, owner: UserClass | undefined): boolean | undefined {
  const same = sameBoxed(x, y);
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
