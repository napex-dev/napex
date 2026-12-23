// Operator semantics. Each rule here should be backed by a conformance case.

import {
  ApexException,
  Decimal,
  NotImplementedError,
  boolean,
  decimal,
  double,
  integer,
  MS_PER_DAY,
  dateValue,
  datetimeValue,
  long,
  nullPointer,
  string,
  temporalEquals,
  temporalOf,
  datetimeOfDate,
  toApexString,
  type Value,
} from '@napex/plugin-api';
import { isBitwiseOp, type BinaryOp } from '@napex/parser';
import { divideDecimals } from './decimal-divide.ts';
import { bitwise } from './bitwise.ts';

type Num = Extract<Value, { t: 'Integer' | 'Long' | 'Decimal' | 'Double' }>;

const RANK = { Integer: 0, Long: 1, Decimal: 2, Double: 2 } as const;

function isNum(v: Value): v is Num {
  return v !== null && (v.t === 'Integer' || v.t === 'Long' || v.t === 'Decimal' || v.t === 'Double');
}

/** Widens a numeric value to the given numeric type. */
export function widen(v: Num, to: Num['t']): Num {
  if (v.t === to) return v;
  switch (to) {
    case 'Long':
      return long(BigInt(v.v as number)) as Num;
    case 'Decimal':
      if (v.t === 'Integer' || v.t === 'Long') return decimal(Decimal.fromInt(v.v)) as Num;
      if (v.t === 'Double') return decimal(Decimal.fromDouble(v.v)) as Num;
      break;
    case 'Double':
      if (v.t === 'Integer') return double(v.v) as Num;
      if (v.t === 'Long') return double(Number(v.v)) as Num;
      if (v.t === 'Decimal') return double(v.v.toNumber()) as Num;
      break;
  }
  throw new NotImplementedError(`conversion from ${v.t} to ${to}`);
}

function common(a: Num, b: Num): Num['t'] {
  // A Decimal with a Double is Decimal arithmetic on the Double's printed digits (case ops/107).
  if ((a.t === 'Decimal' && b.t === 'Double') || (a.t === 'Double' && b.t === 'Decimal')) return 'Decimal';
  return RANK[a.t] >= RANK[b.t] ? a.t : b.t;
}

function arith(op: '+' | '-' | '*' | '/', a: Num, b: Num): Value {
  const t = common(a, b);
  const x = widen(a, t);
  const y = widen(b, t);
  switch (t) {
    case 'Integer': {
      const p = x.v as number;
      const q = y.v as number;
      if (op === '+') return integer(p + q);
      if (op === '-') return integer(p - q);
      if (op === '*') return integer(Math.imul(p, q));
      if (q === 0) throw new ApexException('System.MathException', 'Divide by 0');
      return integer(Math.trunc(p / q));
    }
    case 'Long': {
      const p = x.v as bigint;
      const q = y.v as bigint;
      if (op === '+') return long(p + q);
      if (op === '-') return long(p - q);
      if (op === '*') return long(p * q);
      if (q === 0n) throw new ApexException('System.MathException', 'Divide by 0');
      return long(p / q);
    }
    case 'Decimal': {
      const p = x.v as Decimal;
      const q = y.v as Decimal;
      if (op === '*') return decimal(new Decimal(p.unscaled * q.unscaled, p.scale + q.scale));
      if (op === '/') return decimal(divideDecimals(p, q));
      const [m, n, scale] = Decimal.align(p, q);
      return decimal(new Decimal(op === '+' ? m + n : m - n, scale));
    }
    case 'Double': {
      const p = x.v as number;
      const q = y.v as number;
      if (op === '/' && q === 0) throw new NotImplementedError('Double division by zero');
      return double(op === '+' ? p + q : op === '-' ? p - q : op === '*' ? p * q : p / q);
    }
  }
}

/** -1, 0 or 1. Both values must be numbers. */
function compareNums(a: Num, b: Num): number {
  const t = common(a, b);
  const x = widen(a, t);
  const y = widen(b, t);
  if (t === 'Decimal') {
    const [m, n] = Decimal.align(x.v as Decimal, y.v as Decimal);
    return m < n ? -1 : m > n ? 1 : 0;
  }
  const p = x.v as number | bigint;
  const q = y.v as number | bigint;
  return p < q ? -1 : p > q ? 1 : 0;
}

/** Apex `==`: value equality; Strings compare case-insensitively. */
export function looseEquals(a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (isNum(a) && isNum(b)) return compareNums(a, b) === 0;
  if (a.t === 'String' && b.t === 'String') return a.v.toLowerCase() === b.v.toLowerCase();
  if (a.t === 'Boolean' && b.t === 'Boolean') return a.v === b.v;
  // An Object holding something else is not equal to a Boolean, whichever it is (case ops/123).
  if (a.t === 'Boolean' || b.t === 'Boolean') return false;
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  if (ta && tb) return temporalEquals(ta, tb);
  // Objects without an equals() override compare by reference; the interpreter dispatches overrides first.
  if (a.t === 'Ref' && b.t === 'Ref') return a.v === b.v;
  // A String is no number, record, type token or other object, even one that prints the same text (case strings/092).
  if ((a.t === 'String' && (b.t === 'Ref' || isNum(b))) || (b.t === 'String' && (a.t === 'Ref' || isNum(a)))) return false;
  if (a.t !== b.t) throw new NotImplementedError(`== between ${a.t} and ${b.t}`);
  return false;
}

/** Apex `===`: reference equality; for primitives, exact equality. */
function strictEquals(a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (a.t === 'String' && b.t === 'String') return a.v === b.v;
  if (a.t === 'Ref' || b.t === 'Ref') return a.t === b.t && a.v === b.v;
  // Values of different kinds behind Object operands are never exactly equal (case core/045).
  if (a.t !== b.t && !(isNum(a) && isNum(b))) return false;
  return looseEquals(a, b);
}

/** A number of days as a Datetime adds it: `dt + 1`, `dt - 0.5` (case dates/002). */
function dayCount(n: Num): number {
  return n.t === 'Long' ? Number(n.v) : n.t === 'Decimal' ? n.v.toNumber() : (n.v as number);
}

/** `+` and `-` with a Date or Datetime on the left and a number of days on the right (cases dates/001, 002). */
function temporalArith(op: '+' | '-', a: Value, b: Value): Value | undefined {
  const t = a === null ? undefined : temporalOf(a);
  if (!t) return undefined;
  if (b === null) throw nullPointer();
  if (!isNum(b)) throw new NotImplementedError(`operator ${op} on ${t.kind} and ${b.t === 'Ref' ? (temporalOf(b)?.kind ?? 'an object') : b.t}`);
  if (t.kind === 'Time') throw new NotImplementedError(`operator ${op} on Time`);
  const n = (op === '+' ? 1 : -1) * dayCount(b);
  if (t.kind === 'Date') {
    if (b.t !== 'Integer' && b.t !== 'Long') throw new NotImplementedError(`Date ${op} a ${b.t}`);
    return dateValue(t.key + n);
  }
  // Only a whole number of milliseconds: how the org rounds a fraction of one is not recorded.
  const ms = n * MS_PER_DAY;
  const whole = b.t === 'Decimal' ? (b.v.unscaled * BigInt(MS_PER_DAY)) % 10n ** BigInt(b.v.scale) === 0n : Math.abs(ms - Math.round(ms)) < 1e-6;
  if (!whole) throw new NotImplementedError(`Datetime ${op} ${b.t} of a fraction of a millisecond`);
  return datetimeValue(t.key + Math.round(ms));
}

// Apex compares strings without case and gives spaces secondary weight (ops/103).
const stringOrder = new Intl.Collator('en', { sensitivity: 'accent' });

export function binary(op: Exclude<BinaryOp, '&&' | '||' | '??'>, a: Value, b: Value, stringNulls = false): Value {
  if (isBitwiseOp(op)) return bitwise(op, a, b);
  switch (op) {
    case '+':
      if ((a !== null && a.t === 'String') || (b !== null && b.t === 'String')) {
        return string(toApexString(a) + toApexString(b));
      }
    // falls through
    case '-':
    case '*':
    case '/':
      if (op === '+' || op === '-') {
        const t = temporalArith(op, a, b);
        if (t) return t;
      }
      if (op === '/' && a !== null && a.t === 'Decimal' && b === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
      if (a === null || b === null) throw nullPointer();
      if (!isNum(a) || !isNum(b)) throw new NotImplementedError(`operator ${op} on ${a.t} and ${b.t}`);
      return arith(op, a, b);
    case '==':
      return boolean(looseEquals(a, b));
    case '!=':
      return boolean(!looseEquals(a, b));
    case '===':
      return boolean(strictEquals(a, b));
    case '!==':
      return boolean(!strictEquals(a, b));
    case '<':
    case '<=':
    case '>':
    case '>=': {
      if ((a === null || a.t === 'String') && (b === null || b.t === 'String') && (a || b || stringNulls)) {
        const d = a === null ? (b === null ? 0 : -1) : b === null ? 1 :
          stringOrder.compare(a.v.replaceAll(' ', ''), b.v.replaceAll(' ', '')) || stringOrder.compare(b.v, a.v);
        return boolean(op === '<' ? d < 0 : op === '<=' ? d <= 0 : op === '>' ? d > 0 : d >= 0);
      }
      if (a === null || b === null) return boolean(false);
      let ta = temporalOf(a);
      let tb = temporalOf(b);
      // A Date compared with a Datetime is the Datetime of its midnight in GMT (case dates/071).
      if (ta?.kind === 'Date' && tb?.kind === 'Datetime') ta = temporalOf(datetimeOfDate(a)!);
      if (tb?.kind === 'Date' && ta?.kind === 'Datetime') tb = temporalOf(datetimeOfDate(b)!);
      if (ta || tb) {
        if (!ta || !tb || ta.kind !== tb.kind) throw new NotImplementedError(`comparison ${op} on ${ta?.kind ?? a.t} and ${tb?.kind ?? b.t}`);
        const d = ta.key - tb.key;
        return boolean(op === '<' ? d < 0 : op === '<=' ? d <= 0 : op === '>' ? d > 0 : d >= 0);
      }
      if (!isNum(a) || !isNum(b)) throw new NotImplementedError(`comparison ${op} on ${a.t} and ${b.t}`);
      const c = compareNums(a, b);
      return boolean(op === '<' ? c < 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : c >= 0);
    }
  }
}

export function negate(v: Value): Value {
  if (v === null) throw nullPointer();
  switch (v.t) {
    case 'Integer':
      return integer(-v.v);
    case 'Long':
      return long(-v.v);
    case 'Decimal':
      return decimal(new Decimal(-v.v.unscaled, v.v.scale));
    case 'Double':
      return double(-v.v);
    default:
      throw new NotImplementedError(`unary minus on ${v.t}`);
  }
}

/**
 * Converts a value for storage in a variable of the declared type. A Double reaches a Decimal only at run time, as
 * the Number fields of a delivered platform event do (event-bus.ts): it becomes the Decimal of its printed digits, as a cast makes it.
 */
export function coerce(v: Value, typeName: string): Value {
  if (v === null || !isNum(v)) return v;
  const t = typeName.toLowerCase();
  if (t === 'long' || t === 'decimal' || t === 'double') {
    const target = ({ long: 'Long', decimal: 'Decimal', double: 'Double' } as const)[t];
    return RANK[v.t] <= RANK[target] && v.t !== target ? widenCast(v, target) : v;
  }
  return v;
}

export type NumTag = Num['t'];

export function isNumber(v: Value): v is Num {
  return isNum(v);
}

/** The numeric type a type name denotes, if any. */
export function numericTag(typeName: string): NumTag | undefined {
  return ({ integer: 'Integer', long: 'Long', decimal: 'Decimal', double: 'Double' } as const)[
    typeName.toLowerCase().replace(/^system\./, '') as 'integer'
  ];
}

/**
 * A cast that always succeeds, even through Object: Integer to Long, Decimal or
 * Double, Long to Decimal or Double, and Decimal to and from Double (cases
 * ops/008, 025, 026). A Double becomes the Decimal of its printed digits.
 */
export function widenCast(v: Num, to: NumTag): Num {
  if (v.t === to) return v;
  if (v.t === 'Decimal' && to === 'Double') return double(v.v.toNumber()) as Num;
  if (v.t === 'Double' && to === 'Decimal') return decimal(Decimal.fromDouble(v.v)) as Num;
  return widen(v, to);
}

/**
 * A narrowing cast, allowed only when the operand's static type is numeric
 * (cases ops/010, 027): Java's conversions, truncating toward zero and keeping
 * the low bits, as `(Integer) 3000000000L` is -1294967296.
 */
export function narrowCast(v: Num, to: 'Integer' | 'Long'): Num {
  let whole: bigint;
  if (v.t === 'Integer') whole = BigInt(v.v);
  else if (v.t === 'Long') whole = v.v;
  else if (v.t === 'Decimal') whole = v.v.scale >= 0 ? v.v.unscaled / 10n ** BigInt(v.v.scale) : v.v.unscaled * 10n ** BigInt(-v.v.scale);
  else {
    // Java saturates a Double cast to int or long.
    if (Number.isNaN(v.v)) whole = 0n;
    else {
      const bits = to === 'Integer' ? 32 : 64;
      const max = 2n ** BigInt(bits - 1);
      if (!Number.isFinite(v.v)) whole = v.v > 0 ? max - 1n : -max;
      else {
        const t = BigInt(Math.trunc(v.v));
        whole = t >= max ? max - 1n : t < -max ? -max : t;
      }
    }
  }
  return (to === 'Integer' ? integer(Number(BigInt.asIntN(32, whole))) : long(BigInt.asIntN(64, whole))) as Num;
}
