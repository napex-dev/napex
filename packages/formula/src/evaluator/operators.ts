// The formula operators on evaluated operands: unary and binary arithmetic, concatenation, equality and comparison, with the type errors Salesforce gives.

import type { FormulaValue, SfTime } from './context.ts';
import { FormulaError } from './errors.ts';
import { decimalAdd, decimalMultiply, decimalSubtract } from './decimal.ts';
import { describeValueType, isSfTime, isDate, isDateOnly, toNumber, toText, markDateTime } from './coercion.ts';
import { isAnyPicklistValue, getPicklistFieldName } from './schema.ts';

const MS_PER_DAY = 86_400_000;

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

export function equalityOperation(op: string, left: FormulaValue, right: FormulaValue, blanksAreNotText: () => boolean): FormulaValue {
  assertNotPicklist(left);
  assertNotPicklist(right);
  if (left !== null && right !== null && operandType(left) !== operandType(right)) {
    throw new FormulaError(`Incorrect parameter type for operator '${op}'. Expected ${operandType(left)}, received ${operandType(right)}`);
  }
  const equal = equality(left, right, blanksAreNotText);
  return equal === null || op === '=' || op === '==' ? equal : !equal;
}

export const operandType = (value: FormulaValue): string => (isAnyPicklistValue(value) ? 'Text' : describeValueType(value));

export function binaryOperation(op: string, left: FormulaValue, right: FormulaValue): FormulaValue {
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
    case '<':
    case '>':
    case '<=':
    case '>=':
      return comparison(left, right, op);
    default:
      throw new FormulaError(`Unknown operator: ${op}`);
  }
}

function assertNotPicklist(val: FormulaValue): void {
  if (isAnyPicklistValue(val)) {
    const name = getPicklistFieldName(val) ?? 'unknown';
    throw new FormulaError(`Field ${name} is a picklist field. Picklist fields are only supported in certain functions.`);
  }
}

function blankWithTemporal(left: FormulaValue, right: FormulaValue): boolean {
  const temporal = (v: FormulaValue) => isDate(v) || isSfTime(v);
  return (left === null && temporal(right)) || (right === null && temporal(left));
}

function assertNotBoolean(left: FormulaValue, right: FormulaValue, op: string): void {
  if (typeof left === 'boolean' || typeof right === 'boolean') {
    throw new FormulaError(`Incorrect parameter type for operator '${op}'. Expected Number, Date, Date/Time, received Boolean`);
  }
}

function assertNotString(left: FormulaValue, right: FormulaValue, op: string): void {
  if (typeof left === 'string' || typeof right === 'string') {
    throw new FormulaError(`Incorrect parameter type for operator '${op}'. Expected Number, Date, Date/Time, received Text`);
  }
}

function assertArithmeticTypes(left: FormulaValue, right: FormulaValue, op: string): void {
  assertNotBoolean(left, right, op);
  assertNotString(left, right, op);
}

function add(left: FormulaValue, right: FormulaValue): FormulaValue {
  if (blankWithTemporal(left, right)) return null;

  if (typeof left === 'string' || typeof right === 'string') {
    return (toText(left) ?? '') + (toText(right) ?? '');
  }

  if (isDate(left) && isDate(right)) {
    const rType = isDateOnly(right) ? 'Date' : 'Date/Time';
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${rType}`);
  }

  if (isDate(left) && typeof right === 'number') {
    return addDaysToDate(left, right);
  }
  if (typeof left === 'number' && isDate(right)) {
    return addDaysToDate(right, left);
  }

  if (isDate(left) || isDate(right)) {
    const received = describeValueType(isDate(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${received}`);
  }

  if (isSfTime(left) && isSfTime(right)) {
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received Time`);
  }

  if (isSfTime(left) && typeof right === 'number') {
    return addToTime(left, right);
  }
  if (typeof left === 'number' && isSfTime(right)) {
    return addToTime(right, left);
  }

  if (isSfTime(left) || isSfTime(right)) {
    const received = describeValueType(isSfTime(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '+'. Expected Number, received ${received}`);
  }

  assertNotBoolean(left, right, '+');
  if (left === null || right === null) return null;
  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  return decimalAdd(ln, rn);
}

function subtract(left: FormulaValue, right: FormulaValue): FormulaValue {
  if (blankWithTemporal(left, right)) return null;

  if (isDate(left) && isDate(right)) {
    return (left.getTime() - right.getTime()) / MS_PER_DAY;
  }

  if (isDate(left) && typeof right === 'number') {
    return addDaysToDate(left, -right);
  }

  if (isSfTime(left) && isSfTime(right)) {
    return { timeInMillis: (left.timeInMillis - right.timeInMillis + MS_PER_DAY) % MS_PER_DAY };
  }

  if (isSfTime(left) && typeof right === 'number') {
    return addToTime(left, -right);
  }

  if (isDate(left) || isDate(right)) {
    const received = describeValueType(isDate(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '-'. Expected Number, received ${received}`);
  }
  if (isSfTime(left) || isSfTime(right)) {
    const received = describeValueType(isSfTime(left) ? right : left);
    throw new FormulaError(`Incorrect parameter type for operator '-'. Expected Time, received ${received}`);
  }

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

  if (base !== 0 && Math.log10(Math.abs(base)) * Math.abs(exp) > 64) {
    throw new FormulaError('Exponent overflow');
  }

  let result = Math.pow(base, exp);

  if (Math.abs(result) < 1e-39 && result !== 0) {
    result = 0;
  }

  return result;
}

function addDaysToDate(d: Date, days: number): Date {
  if (isDateOnly(d)) {
    const wholeDays = Math.trunc(days);
    return new Date(d.getTime() + wholeDays * MS_PER_DAY);
  } else {
    const ms = Math.round((days * MS_PER_DAY) / 1000) * 1000;
    return markDateTime(new Date(d.getTime() + ms));
  }
}

function addToTime(time: SfTime, value: number): SfTime {
  const ms = time.timeInMillis + value;
  return { timeInMillis: ((ms % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY };
}

function concat(left: FormulaValue, right: FormulaValue): string {
  const l = toText(left) ?? '';
  const r = toText(right) ?? '';
  return l + r;
}

export function equality(left: FormulaValue, right: FormulaValue, blanksAreNotText: () => boolean): boolean | null {
  const leftIsString = typeof left === 'string';
  const rightIsString = typeof right === 'string';
  const leftIsNull = left === null;
  const rightIsNull = right === null;

  if (leftIsNull && rightIsNull && blanksAreNotText()) return null;

  if (leftIsString || rightIsString || (leftIsNull && rightIsNull)) {
    const l = leftIsNull ? '' : leftIsString ? left : (toText(left) ?? '');
    const r = rightIsNull ? '' : rightIsString ? right : (toText(right) ?? '');
    return l === r;
  }

  if (leftIsNull || rightIsNull) {
    return null;
  }

  if (isDate(left) && isDate(right)) {
    return left.getTime() === right.getTime();
  }

  if (isSfTime(left) && isSfTime(right)) {
    return left.timeInMillis === right.timeInMillis;
  }

  if (typeof left === 'number' && typeof right === 'number') {
    return left === right;
  }
  if (typeof left === 'boolean' && typeof right === 'boolean') {
    return left === right;
  }

  return toText(left) === toText(right);
}

type Ordering = '<' | '>' | '<=' | '>=';

function ordered<T extends number | string>(op: Ordering, a: T, b: T): boolean {
  switch (op) {
    case '<':
      return a < b;
    case '>':
      return a > b;
    case '<=':
      return a <= b;
    case '>=':
      return a >= b;
  }
}

function comparison(left: FormulaValue, right: FormulaValue, op: Ordering): FormulaValue {
  if (left === null || right === null) return null;

  if (isDate(left) && isDate(right)) {
    return ordered(op, left.getTime(), right.getTime());
  }

  if (isSfTime(left) && isSfTime(right)) {
    return ordered(op, left.timeInMillis, right.timeInMillis);
  }

  if (typeof left === 'string' && typeof right === 'string') {
    return ordered(op, left, right);
  }

  const ln = toNumber(left);
  const rn = toNumber(right);
  if (ln === null || rn === null) return null;
  return ordered(op, ln, rn);
}
