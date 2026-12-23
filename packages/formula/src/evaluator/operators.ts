// The formula operators on evaluated operands: unary and binary arithmetic, concatenation, equality and comparison, with the type errors Salesforce gives.

import type { FormulaValue, SfTime } from './context.ts';
import { FormulaError } from './errors.ts';
import { decimalAdd, decimalMultiply, decimalSubtract } from './decimal.ts';
import { describeValueType, isSfTime, isDate, isDateOnly, toNumber, toText, markDateTime } from './coercion.ts';
import { isAnyPicklistValue, getPicklistFieldName } from './schema.ts';

const MS_PER_DAY = 86_400_000;

/** `-x`, `+x` and `!x` / `NOT x` of an evaluated operand. */
export function unaryOperation(operator: string, val: FormulaValue): FormulaValue {
  assertNotPicklist(val);
  switch (operator) {
    case '-': {
      if (val === null) return null;
      if (typeof val !== 'number') {
        throw new FormulaError(`Incorrect parameter type for operator '-'. Expected Number, received ${describeValueType(val)}`);
      }
      return -val;
    }
    case '+': {
      if (val === null) return null;
      if (typeof val !== 'number') {
        throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${describeValueType(val)}`);
      }
      return val;
    }
    case '!':
    case 'NOT': {
      if (val === null) return null;
      if (typeof val !== 'boolean') {
        throw new FormulaError(`Incorrect parameter type for operator '${operator}'. Expected Boolean, received ${describeValueType(val)}`);
      }
      return !val;
    }
    default:
      throw new FormulaError(`Unknown unary operator: ${operator}`);
  }
}

/** A binary operator other than `&&` and `||` (which short-circuit) on its evaluated operands. */
export function binaryOperation(op: string, left: FormulaValue, right: FormulaValue): FormulaValue {
  // Picklist values cannot be used in any operator
  assertNotPicklist(left);
  assertNotPicklist(right);

  switch (op) {
    case '+':
      return add(left, right);
    case '-':
      return subtract(left, right);
    case '*':
      return multiply(left, right);
    case '/':
      return divide(left, right);
    case '^':
      return exponent(left, right);
    case '&':
      return concat(left, right);
    case '=':
      return equality(left, right);
    case '<>':
    case '!=': {
      const eq = equality(left, right);
      if (eq === null) return null;
      return !eq;
    }
    case '<':
      return comparison(left, right, (a, b) => a < b);
    case '>':
      return comparison(left, right, (a, b) => a > b);
    case '<=':
      return comparison(left, right, (a, b) => a <= b);
    case '>=':
      return comparison(left, right, (a, b) => a >= b);
    default:
      throw new FormulaError(`Unknown operator: ${op}`);
  }
}

/** Throws if the value is a picklist value (operators don't support picklists). */
function assertNotPicklist(val: FormulaValue): void {
  if (isAnyPicklistValue(val)) {
    const name = getPicklistFieldName(val) ?? 'unknown';
    throw new FormulaError(`Field ${name} is a picklist field. Picklist fields are only supported in certain functions.`);
  }
}

// ── Arithmetic ────────────────────────────────────────────────────

function blankWithTemporal(left: FormulaValue, right: FormulaValue): boolean {
  const temporal = (v: FormulaValue) => isDate(v) || isSfTime(v);
  return (left === null && temporal(right)) || (right === null && temporal(left));
}

/** Salesforce rejects booleans in arithmetic operators (+, -, *, /, ^). */
function assertNotBoolean(left: FormulaValue, right: FormulaValue, op: string): void {
  if (typeof left === 'boolean' || typeof right === 'boolean') {
    throw new FormulaError(`Incorrect parameter type for operator '${op}'. Expected Number, Date, Date/Time, received Boolean`);
  }
}

/** Salesforce rejects strings in arithmetic operators (-, *, /, ^). Not + since + does concatenation. */
function assertNotString(left: FormulaValue, right: FormulaValue, op: string): void {
  if (typeof left === 'string' || typeof right === 'string') {
    throw new FormulaError(`Incorrect parameter type for operator '${op}'. Expected Number, Date, Date/Time, received Text`);
  }
}

/** Rejects non-numeric types in strict arithmetic (-, *, /, ^). */
function assertArithmeticTypes(left: FormulaValue, right: FormulaValue, op: string): void {
  assertNotBoolean(left, right, op);
  assertNotString(left, right, op);
}

function add(left: FormulaValue, right: FormulaValue): FormulaValue {
  // A blank operand with a date, datetime or time gives blank
  if (blankWithTemporal(left, right)) return null;

  // String + String → concatenation (like &)
  if (typeof left === 'string' || typeof right === 'string') {
    return (toText(left) ?? '') + (toText(right) ?? '');
  }

  // Date + Date or DateTime + DateTime → error (Salesforce rejects this)
  if (isDate(left) && isDate(right)) {
    const rType = isDateOnly(right) ? 'Date' : 'Date/Time';
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${rType}`);
  }

  // Date + Number or Number + Date
  if (isDate(left) && typeof right === 'number') {
    return addDaysToDate(left, right);
  }
  if (typeof left === 'number' && isDate(right)) {
    return addDaysToDate(right, left);
  }

  // Date/DateTime + non-number → error
  if (isDate(left) || isDate(right)) {
    const received = describeValueType(isDate(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${received}`);
  }

  // SfTime + SfTime → error (can subtract times but not add them)
  if (isSfTime(left) && isSfTime(right)) {
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received Time`);
  }

  // SfTime + Number
  if (isSfTime(left) && typeof right === 'number') {
    return addToTime(left, right);
  }
  if (typeof left === 'number' && isSfTime(right)) {
    return addToTime(right, left);
  }

  // SfTime + non-number → error
  if (isSfTime(left) || isSfTime(right)) {
    const received = describeValueType(isSfTime(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${received}`);
  }

  // Numeric addition
  assertNotBoolean(left, right, '+');
  if (left === null || right === null) return null;
  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  return decimalAdd(ln, rn);
}

function subtract(left: FormulaValue, right: FormulaValue): FormulaValue {
  // A blank operand with a date, datetime or time gives blank
  if (blankWithTemporal(left, right)) return null;

  // Date - Date → days between
  if (isDate(left) && isDate(right)) {
    return (left.getTime() - right.getTime()) / MS_PER_DAY;
  }

  // Date - Number → subtract days
  if (isDate(left) && typeof right === 'number') {
    return addDaysToDate(left, -right);
  }

  // SfTime - SfTime
  if (isSfTime(left) && isSfTime(right)) {
    return { timeInMillis: (left.timeInMillis - right.timeInMillis + MS_PER_DAY) % MS_PER_DAY };
  }

  // SfTime - Number → subtract from time
  if (isSfTime(left) && typeof right === 'number') {
    return addToTime(left, -right);
  }

  // Date/DateTime/SfTime with invalid partner → error
  if (isDate(left) || isDate(right)) {
    const received = describeValueType(isDate(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '-'. Expected Number, received ${received}`);
  }
  if (isSfTime(left) || isSfTime(right)) {
    const received = describeValueType(isSfTime(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '-'. Expected Time, received ${received}`);
  }

  // Numeric
  assertArithmeticTypes(left, right, '-');
  if (left === null || right === null) return null;
  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  return decimalSubtract(ln, rn);
}

function multiply(left: FormulaValue, right: FormulaValue): FormulaValue {
  assertArithmeticTypes(left, right, '*');
  if (left === null || right === null) return null;
  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  return decimalMultiply(ln, rn);
}

function divide(left: FormulaValue, right: FormulaValue): FormulaValue {
  assertArithmeticTypes(left, right, '/');
  if (left === null || right === null) return null;
  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  if (rn === 0) throw new FormulaError('Division by zero');
  return ln / rn;
}

function exponent(left: FormulaValue, right: FormulaValue): FormulaValue {
  assertArithmeticTypes(left, right, '^');
  if (left === null || right === null) return null;
  const base = toNumber(left);
  const exp = toNumber(right);
  if (base === null || exp === null) return null;

  // Overflow protection
  if (base !== 0 && Math.log10(Math.abs(base)) * Math.abs(exp) > 64) {
    throw new FormulaError('Exponent overflow');
  }

  let result = Math.pow(base, exp);

  // Underflow: results < 1e-39 → 0
  if (Math.abs(result) < 1e-39 && result !== 0) {
    result = 0;
  }

  return result;
}

// ── Date/Time arithmetic helpers ──────────────────────────────────

function addDaysToDate(d: Date, days: number): Date {
  if (isDateOnly(d)) {
    // Date (not DateTime): truncate fractional part
    const wholeDays = Math.trunc(days);
    return new Date(d.getTime() + wholeDays * MS_PER_DAY);
  } else {
    // DateTime: round fractional part to nearest second
    const ms = Math.round((days * MS_PER_DAY) / 1000) * 1000;
    return markDateTime(new Date(d.getTime() + ms));
  }
}

function addToTime(time: SfTime, value: number): SfTime {
  const ms = time.timeInMillis + value;
  return { timeInMillis: ((ms % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY };
}

// ── String concat ─────────────────────────────────────────────────

function concat(left: FormulaValue, right: FormulaValue): string {
  // Null treated as ""
  const l = toText(left) ?? '';
  const r = toText(right) ?? '';
  return l + r;
}

// ── Equality ──────────────────────────────────────────────────────

function equality(left: FormulaValue, right: FormulaValue): FormulaValue {
  // String equality mode: if either operand is a string, or both are null
  const leftIsString = typeof left === 'string';
  const rightIsString = typeof right === 'string';
  const leftIsNull = left === null;
  const rightIsNull = right === null;

  if (leftIsString || rightIsString || (leftIsNull && rightIsNull)) {
    // Coerce nulls to "" for comparison
    const l = leftIsNull ? '' : leftIsString ? left : (toText(left) ?? '');
    const r = rightIsNull ? '' : rightIsString ? right : (toText(right) ?? '');
    return l === r;
  }

  // If either is null in non-string context → three-valued null
  if (leftIsNull || rightIsNull) {
    return null;
  }

  // Date comparison
  if (isDate(left) && isDate(right)) {
    return left.getTime() === right.getTime();
  }

  // SfTime comparison
  if (isSfTime(left) && isSfTime(right)) {
    return left.timeInMillis === right.timeInMillis;
  }

  // Numeric/boolean comparison
  if (typeof left === 'number' && typeof right === 'number') {
    return left === right;
  }
  if (typeof left === 'boolean' && typeof right === 'boolean') {
    return left === right;
  }

  // Fallback: coerce to text
  return toText(left) === toText(right);
}

// ── Comparison ────────────────────────────────────────────────────

function comparison(left: FormulaValue, right: FormulaValue, cmp: (a: number, b: number) => boolean): FormulaValue {
  if (left === null || right === null) return null;

  // Date comparison
  if (isDate(left) && isDate(right)) {
    return cmp(left.getTime(), right.getTime());
  }

  // SfTime comparison
  if (isSfTime(left) && isSfTime(right)) {
    return cmp(left.timeInMillis, right.timeInMillis);
  }

  // String comparison
  if (typeof left === 'string' && typeof right === 'string') {
    // Code-point comparison; `cmp` tells which operator it is: the direction it takes, and whether it holds for equal values (case formulaeval/022).
    const orEqual = cmp(0, 0);
    if (cmp(-1, 0)) return orEqual ? left <= right : left < right;
    if (cmp(1, 0)) return orEqual ? left >= right : left > right;
    return false;
  }

  // Numeric comparison
  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  return cmp(ln, rn);
}
