// Checker: operands — what an operator refuses of the types beside it (cases compile/210-215, 220-226, 240, 246, 247, 248).

import * as A from '@napex/apex-parser';
import { bareName, isNamed, isTextAndId, named, numericRank, NUMERIC_RANK, sameStatic, takesChildRecords, UNKNOWN, type Named, type StaticType } from '../types/static-type.ts';
import { hasUnknown, type Ctx, type Checker } from '../checker.ts';
import { genericFits, isPrimitiveBesideException, isPrimitiveOrScalar, isSObjectList, isScriptOfSource, narrowsElements, unrelatedCollections } from '../types/typing.ts';
import { kindOfValue, mayBeInterface, shownType } from '../types/conversions.ts';
import { refusedType } from '../types/narrowing.ts';
import { refuseFinalStore } from './final-stores.ts';
import { writeable } from './expressions.ts';
import { storedValue } from './statements.ts';

const TEMPORALS: Record<string, { adds: string[]; refusal: string }> = {
  date: { adds: ['Integer', 'Long'], refusal: 'Date expressions must use Integer or Long' },
  time: { adds: ['Integer', 'Long'], refusal: 'Time expressions must use Integer or Long' },
  datetime: { adds: ['Integer', 'Decimal', 'Double'], refusal: 'Date/time expressions must use Integer or Double or Decimal' },
};

const NOT_NUMBERS = 'Arithmetic expressions must use numeric arguments';

const isObject = (t: StaticType): boolean => isNamed(t, 'Object');

const takes = (ck: Checker, value: A.Expr, from: StaticType, to: StaticType): boolean => !refusedType(ck, value, from, to);

const orderable = (t: StaticType): boolean => numericRank(t) >= 0 || ['String', 'Id', 'Date', 'Datetime', 'Time'].some((name) => isNamed(t, name));

const tokenName = (t: StaticType): string | undefined => (t.kind === 'named' && !t.user ? /^(?:schema\.)?(sobject(?:field|type))$/i.exec(t.name)?.[1]!.toLowerCase() : undefined);

const differentTokens = (l: StaticType, r: StaticType): boolean => !!tokenName(l) && !!tokenName(r) && tokenName(l) !== tokenName(r);

export function joinedType(ck: Checker, a: A.Expr, at: StaticType, b: A.Expr, bt: StaticType): StaticType | undefined {
  if (at.kind === 'void' || bt.kind === 'void') return UNKNOWN;
  if (at.kind === 'null') return bt;
  if (bt.kind === 'null') return at;
  if (isObject(at) || isObject(bt)) return named('Object');
  if (at.kind === 'unknown' || bt.kind === 'unknown') return UNKNOWN;
  const [first, second] = [takes(ck, b, bt, at), takes(ck, a, at, bt)];
  if (first && second) return sameStatic(at, bt) || isTextAndId(at, bt) || (numericRank(at) >= 0 && numericRank(bt) >= 0) ? at : UNKNOWN;
  if (first) return at;
  return second ? bt : undefined;
}

const COMPARED: Partial<Record<A.BinaryOp, 'loose' | 'exact' | 'ordered'>> = { '==': 'loose', '!=': 'loose', '===': 'exact', '!==': 'exact', '<': 'ordered', '<=': 'ordered', '>': 'ordered', '>=': 'ordered' };

export function comparisonExpr(ck: Checker, e: A.BinaryExpr, sound: boolean, l: StaticType, r: StaticType): StaticType {
  const problem = sound ? comparison(ck, e, COMPARED[e.op]!, l, r) : undefined;
  if (problem) ck.report(problem, e.loc);
  return problem ? UNKNOWN : named('Boolean');
}

function comparison(ck: Checker, e: A.BinaryExpr, how: 'loose' | 'exact' | 'ordered', l: StaticType, r: StaticType): string | undefined {
  if (l.kind === 'unknown' || r.kind === 'unknown' || l.kind === 'void' || r.kind === 'void') return undefined;
  const mismatch = `Comparison arguments must be compatible types: ${shownType(ck, l)}, ${shownType(ck, r)}`;
  if (l.kind === 'null' || r.kind === 'null') return how === 'loose' ? undefined : mismatch;
  const unordered = (t: StaticType) => `Inequality operator not allowed for this type: ${shownType(ck, t)}`;
  const object = [l, r].find(isObject);
  if (object && how === 'ordered') return unordered(object);
  if (differentTokens(l, r) || (!takes(ck, e.right, r, l) && !takes(ck, e.left, l, r))) return mismatch;
  if (how === 'loose' || object) return undefined;
  const wider = widerOf(ck, e, l, r);
  if (how === 'ordered') return orderable(l) ? undefined : unordered(wider);
  return isPrimitiveOrScalar(wider) ? `Exact equality operator only allowed for reference types: ${shownType(ck, wider)}` : undefined;
}

function widerOf(ck: Checker, e: A.BinaryExpr, l: StaticType, r: StaticType): StaticType {
  if (numericRank(l) >= 0) return [l, r].find((t) => isNamed(t, 'Decimal')) ?? (numericRank(l) > numericRank(r) ? l : r);
  const named = [l, r].find((t) => isNamed(t, 'Id') || isNamed(t, 'Datetime'));
  return named ?? (takes(ck, e.right, r, l) ? l : r);
}

export function castNeverHolds(ck: Checker, value: A.Expr, from: StaticType, to: StaticType): boolean {
  if (from.kind !== 'named' || to.kind !== 'named' || hasUnknown(from) || hasUnknown(to)) return false;
  if (isPrimitiveBesideException(ck, from, to)) return true;
  if (mayBeInterface(ck, from) || mayBeInterface(ck, to)) return false;
  if (from.args.length && to.args.length) return unrelatedCollections(ck, from, to);
  return !takes(ck, value, from, to) && !takes(ck, value, to, from);
}

const ALWAYS_HELD = new Set(['date>datetime', 'id>string', 'decimal>double', 'double>decimal']);

function alwaysInstance(ck: Checker, from: Named, to: Named): boolean {
  if (sameStatic(from, to) || ck.assignable(from, to) === 'yes') return true;
  if (from.sobject && isNamed(to, 'SObject')) return true;
  if (ALWAYS_HELD.has(`${from.name}>${to.name}`.toLowerCase())) return true;
  return isNamed(to, 'Exception') && kindOfValue(ck, from) === 'exception';
}

export function instanceOfVerdict(ck: Checker, value: A.Expr, from: StaticType, to: StaticType): 'always' | 'never' | undefined {
  if (to.kind !== 'named' || hasUnknown(to)) return undefined;
  if (from.kind === 'null') return isSObjectList(to) ? 'never' : 'always';
  if (from.kind !== 'named' || hasUnknown(from)) return undefined;
  if (isScriptOfSource(ck, from, to)) return 'always';
  if (takesChildRecords(from, to)) return 'never';
  if (isSObjectList(from)) {
    if (!to.user && (isObject(to) || (to.args[0] && isNamed(to, 'List') && isObject(to.args[0])))) return 'never';
    if (isNamed(to, 'Iterable') || sameStatic(from, to) || narrowsElements(from, to)) return undefined;
  }
  if (isObject(to)) return 'always';
  if (isObject(from)) return undefined;
  if (from.args.length && to.args.length) {
    if (genericFits(ck, from, to)) return 'always';
    return unrelatedCollections(ck, from, to) ? 'never' : undefined;
  }
  if (alwaysInstance(ck, from, to)) return 'always';
  return castNeverHolds(ck, value, from, to) ? 'never' : undefined;
}

export function walked<T>(ck: Checker, walk: () => T): [types: T, sound: boolean] {
  const before = ck.problems.length;
  const types = walk();
  return [types, ck.problems.length === before];
}

const refusedAsBoolean = (t: StaticType): boolean => t.kind !== 'unknown' && !isNamed(t, 'Boolean');

export function unaryExpr(ck: Checker, e: A.UnaryExpr, ctx: Ctx): StaticType {
  const [t, sound] = walked(ck, () => ck.expr(e.operand, ctx));
  if (e.op === '-') {
    if (!sound || t.kind === 'unknown' || numericRank(t) >= 0) return t;
    ck.report('Unary negation must use a numeric argument', e.loc);
    return UNKNOWN;
  }
  if (e.op !== '!') return t;
  return booleanResult(ck, e.loc, sound, refusedAsBoolean(t) ? '! operator can only be applied to boolean expressions' : undefined);
}

export function logicalExpr(ck: Checker, loc: A.Loc, sound: boolean, l: StaticType, r: StaticType): StaticType {
  return booleanResult(ck, loc, sound, logicalProblem(ck, l, r));
}

function logicalProblem(ck: Checker, l: StaticType, r: StaticType): string | undefined {
  if (l.kind === 'null' || r.kind === 'null') {
    if (l.kind === 'unknown' || r.kind === 'unknown') return undefined;
    return `Comparison arguments must be compatible types: ${shownType(ck, l)}, ${shownType(ck, r)}`;
  }
  return refusedAsBoolean(l) || refusedAsBoolean(r) ? 'Logical operator can only be applied to Boolean' : undefined;
}

function booleanResult(ck: Checker, loc: A.Loc, sound: boolean, problem: string | undefined): StaticType {
  if (sound && problem) ck.report(problem, loc);
  return sound && !problem ? named('Boolean') : UNKNOWN;
}

export function updateExpr(ck: Checker, e: A.UpdateExpr, ctx: Ctx): StaticType {
  if (!['Name', 'Dot', 'Index'].includes(e.target.kind)) {
    ck.report('Expression cannot be assigned', e.loc);
    return UNKNOWN;
  }
  const [t, sound] = walked(ck, () => {
    const t = ck.expr(e.target, ctx);
    refuseFinalStore(ck, e.target, ctx);
    if (e.target.kind === 'Dot') writeable(ck, ck.types.get(e.target.target), e.target.name, e.target.loc, ctx);
    return t;
  });
  if (!sound) return UNKNOWN;
  if (t.kind === 'unknown' || numericRank(t) >= 0) return t;
  const refused = e.prefix ? `prefix ${e.op === '++' ? 'increment' : 'decrement'}` : 'postfix increment/decrement';
  ck.report(`Unary ${refused} can only be applied to numeric expressions: ${shownType(ck, t)}`, { ...e.loc, line: e.opLine });
  return UNKNOWN;
}

export function arithmeticExpr(ck: Checker, loc: A.Loc, sound: boolean, op: A.ArithmeticOp, l: StaticType, r: StaticType): StaticType {
  const result = arithmetic(op, l, r);
  if (typeof result !== 'string') return result;
  if (sound) ck.report(result, loc);
  const temporal = result === NOT_NUMBERS && (op === '*' || op === '/') ? temporalRefusal(l, r) : undefined;
  if (sound && temporal) ck.report(temporal, loc);
  return UNKNOWN;
}

export function compoundAssign(ck: Checker, e: A.AssignExpr, op: A.ArithmeticOp, to: StaticType, ctx: Ctx): StaticType {
  const [from, sound] = walked(ck, () => ck.expr(e.value, ctx));
  const [result, fits] = walked(ck, () => arithmeticExpr(ck, e.loc, sound, op, to, from));
  if (!fits) return to;
  if (e.target.kind === 'Dot') writeable(ck, ck.types.get(e.target.target), e.target.name, e.target.loc, ctx);
  storedValue(ck, e, result, to, e.loc);
  return to;
}

export function bitwiseExpr(ck: Checker, loc: A.Loc, sound: boolean, op: A.BitwiseOp, l: StaticType, r: StaticType): StaticType {
  if (l.kind === 'unknown' || r.kind === 'unknown') return UNKNOWN;
  const shift = A.SHIFT_OPS.includes(op);
  if (!shift && isNamed(l, 'Boolean') && isNamed(r, 'Boolean')) return l;
  const whole = (rank: number) => rank === 0 || rank === 1;
  const [a, b] = [numericRank(l), numericRank(r)];
  if (whole(a) && whole(b)) return named(NUMERIC_RANK[shift ? a : Math.max(a, b)]!);
  if (sound) ck.report(shift ? `${op} operation can only be applied to Integer or Long types` : `${op} operator can only be applied to Boolean expressions or to Integer or Long expressions`, loc);
  return UNKNOWN;
}

const temporalOf = (t: StaticType) => (t.kind === 'named' && !t.user ? TEMPORALS[bareName(t).toLowerCase()] : undefined);

const takesStep = (temporal: { adds: string[] }, t: StaticType): boolean => t.kind === 'named' && !t.user && temporal.adds.includes(t.name);

function temporalRefusal(l: StaticType, r: StaticType): string | undefined {
  const temporal = temporalOf(l);
  return temporal && r.kind !== 'unknown' && !isNamed(r, 'String') && !takesStep(temporal, r) ? temporal.refusal : undefined;
}

function arithmetic(op: A.ArithmeticOp, l: StaticType, r: StaticType): StaticType | string {
  if (l.kind === 'void' || r.kind === 'void') return 'Arithmetic expressions are not allowed on void types';
  if (op === '+' && (isNamed(l, 'String') || isNamed(r, 'String'))) return named('String');
  if (l.kind === 'unknown' || r.kind === 'unknown') return UNKNOWN;
  const temporal = temporalOf(l);
  if (temporal && (op === '+' || op === '-') && !isNamed(r, 'String')) return takesStep(temporal, r) ? l : temporal.refusal;
  const a = numericRank(l);
  const b = numericRank(r);
  if (a < 0 || b < 0) return NOT_NUMBERS;
  const decimalBesideDouble = Math.min(a, b) >= 2 && a !== b;
  return named(decimalBesideDouble ? 'Decimal' : NUMERIC_RANK[Math.max(a, b)]!);
}
