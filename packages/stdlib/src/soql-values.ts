// The query engine's value comparison: SOQL equality, ordering and LIKE of two values, and a WHERE comparison tested against one (cases soql/003, 018, 023).

import { Decimal, MS_PER_DAY, NotImplementedError, civil, dayNumber, temporalOf, type NativeContext, type QueryCondition, type QueryOperand, type QueryOp, type Value } from '@napex/plugin-api';
import { localToUtc, offsetAt, weekStart } from './dates.ts';
import { runningTimeZone } from './userinfo.ts';

type LastNDays = Extract<QueryOperand, { t: 'LastNDays' }>;
// Each literal belongs to one query. Resolve local midnight once, even when scanning many rows.
const ranges = new WeakMap<LastNDays, { today: number; midnight: number }>();

function lastNDays(ctx: NativeContext, literal: LastNDays, op: QueryOp, value: Value): boolean {
  if (value === null) return op === '!=';
  const t = temporalOf(value);
  if (!t || t.kind === 'Time') throw new NotImplementedError('LAST_N_DAYS on a non-date field', ctx.loc);
  let range = ranges.get(literal);
  if (!range) {
    const zone = runningTimeZone(ctx);
    const today = Math.floor((literal.now + offsetAt(zone, literal.now)) / MS_PER_DAY);
    range = { today, midnight: localToUtc(zone, (today - literal.days) * MS_PER_DAY) };
    ranges.set(literal, range);
  }
  const before = t.key < (t.kind === 'Date' ? range.today - literal.days : range.midnight);
  const after = t.kind === 'Date' ? t.key > range.today : Math.floor(t.key / 1000) > Math.floor(literal.now / 1000);
  switch (op) {
    case '=': return !before && !after;
    case '!=': return before || after;
    case '<': return before;
    case '<=': return !after;
    case '>': return after;
    case '>=': return !before;
    default: throw new NotImplementedError(`the SOQL operator ${op} with LAST_N_DAYS`, ctx.loc);
  }
}

type Period = Extract<QueryOperand, { t: 'Period' }>;
const days = new WeakMap<Period, { first: number; last: number; start: number; end: number }>();

/** The day numbers a literal spans: calendar days, months, quarters and years, and the user's locale's weeks (case soql/159). */
function spanOf(ctx: NativeContext, { unit, from, to }: Period, today: number): { first: number; last: number } {
  if (unit === 'day') return { first: today + from, last: today + to };
  if (unit === 'week') {
    const start = today - ((((today + 4) % 7) - weekStart(ctx) + 7) % 7);
    return { first: start + 7 * from, last: start + 7 * to + 6 };
  }
  const { year, month } = civil(today);
  if (unit === 'year') return { first: dayNumber(year + from, 1, 1), last: dayNumber(year + to + 1, 1, 1) - 1 };
  const length = unit === 'month' ? 1 : 3;
  const start = month - ((month - 1) % length);
  return { first: dayNumber(year, start + length * from, 1), last: dayNumber(year, start + length * (to + 1), 1) - 1 };
}

/** A relative date literal: a span of the running user's days. A Date compares with the span, a Datetime with its start and end in the user's zone (case soql/150). */
function periodLiteral(ctx: NativeContext, literal: Period, op: QueryOp, value: Value): boolean {
  if (value === null) return op === '!=';
  const t = temporalOf(value);
  if (!t || t.kind === 'Time') throw new NotImplementedError(`${literal.name} on a non-date field`, ctx.loc);
  let day = days.get(literal);
  if (!day) {
    const zone = runningTimeZone(ctx);
    const span = spanOf(ctx, literal, Math.floor((literal.now + offsetAt(zone, literal.now)) / MS_PER_DAY));
    day = { ...span, start: localToUtc(zone, span.first * MS_PER_DAY), end: localToUtc(zone, (span.last + 1) * MS_PER_DAY) };
    days.set(literal, day);
  }
  const [before, within] = t.kind === 'Date' ? [t.key < day.first, t.key >= day.first && t.key <= day.last] : [t.key < day.start, t.key >= day.start && t.key < day.end];
  const after = !before && !within;
  switch (op) {
    case '=': return within;
    case '!=': return !within;
    case '<': return before;
    case '<=': return before || within;
    case '>': return after;
    case '>=': return after || within;
    default: throw new NotImplementedError(`the SOQL operator ${op} with ${literal.name}`, ctx.loc);
  }
}

/** A comparison of a value with what the condition holds: a record's field, or a group's aggregate (HAVING). */
export function test(ctx: NativeContext, c: Extract<QueryCondition, { kind: 'compare' }>, v: Value): boolean {
  if (!Array.isArray(c.value) && c.value?.t === 'LastNDays') return lastNDays(ctx, c.value, c.op, v);
  if (!Array.isArray(c.value) && c.value?.t === 'Period') return periodLiteral(ctx, c.value, c.op, v);
  const list = Array.isArray(c.value) ? c.value : [c.value];
  switch (c.op) {
    case '=':
      return equal(v, c.value as Value);
    case '!=':
      return !equal(v, c.value as Value);
    case 'in':
      return list.some((x) => x !== null && equal(v, x));
    case 'not in':
      return !list.some((x) => x !== null && equal(v, x));
    case 'like':
      return v?.t === 'String' && (c.value as Value)?.t === 'String' && like(v.v, ((c.value as Value) as { v: string }).v);
    case '<':
    case '>':
    case '<=':
    case '>=': {
      const n = compare(v, c.value as Value);
      // A blank text is below every text (case soql/215); a blank number is neither below nor above.
      if (n === undefined) return v === null && (c.op === '<' || c.op === '<=') && (c.value as Value)?.t === 'String';
      return c.op === '<' ? n < 0 : c.op === '>' ? n > 0 : c.op === '<=' ? n <= 0 : n >= 0;
    }
    default:
      throw new NotImplementedError(`the SOQL operator ${c.op.toUpperCase()}`, ctx.loc);
  }
}

const OPPOSITE: Partial<Record<QueryOp, QueryOp>> = { '<': '>=', '>=': '<', '>': '<=', '<=': '>' };

/**
 * `NOT c` as the org reads it: the negation goes down to each comparison, and an ordering turns into the opposite one, which a blank number
 * does not meet either (case soql/215). Null for a comparison whose negation is the plain complement.
 */
export function negationOf(c: QueryCondition): QueryCondition | null {
  if (c.kind === 'not') return c.item;
  if (c.kind !== 'compare') return { kind: c.kind === 'and' ? 'or' : 'and', items: c.items.map((item) => ({ kind: 'not', item })) };
  const op = OPPOSITE[c.op];
  return op ? { ...c, op } : null;
}

/** SOQL equality: text ignores case (case soql/003), numbers compare by value, null equals null and the empty text (case soql/155). */
function equal(a: Value, b: Value): boolean {
  const blank = (v: Value) => v === null || (v.t === 'String' && v.v === '');
  if (blank(a) || blank(b)) return blank(a) && blank(b);
  if (a === null || b === null) return a === b;
  return compare(a, b) === 0;
}

/**
 * Orders two values; undefined when either is null. Kinds not handled yet
 * (dates, times) are a gap, not a silent mismatch.
 */
export function compare(a: Value, b: Value): number | undefined {
  if (a === null || b === null) return undefined;
  const c = compareKnown(a, b);
  if (c === undefined) throw new NotImplementedError(`comparing ${a.t === 'Ref' ? a.v.type.name : a.t} with ${b.t === 'Ref' ? b.v.type.name : b.t} in SOQL`);
  return c;
}

function compareKnown(a: Exclude<Value, null>, b: Exclude<Value, null>): number | undefined {
  if (a.t === 'String' && b.t === 'String') {
    const x = a.v.toLowerCase();
    const y = b.v.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  // Datetimes compare by the second, as they are stored (case dates/114).
  if (ta && tb) return ta.kind === tb.kind ? Math.sign(ta.kind === 'Datetime' ? Math.floor(ta.key / 1000) - Math.floor(tb.key / 1000) : ta.key - tb.key) : undefined;
  // A Decimal against a Double compares the decimal digits, not the two as Doubles (case numbers/155).
  if ((a.t === 'Decimal' && b.t === 'Double') || (a.t === 'Double' && b.t === 'Decimal')) {
    const exact = (v: typeof a) => (v.t === 'Decimal' ? v.v : Decimal.fromDouble((v as { v: number }).v));
    const [m, n] = Decimal.align(exact(a), exact(b));
    return m < n ? -1 : m > n ? 1 : 0;
  }
  const x = number(a);
  const y = number(b);
  if (x !== undefined && y !== undefined) return x < y ? -1 : x > y ? 1 : 0;
  if (a.t === 'Boolean' && b.t === 'Boolean') return Number(a.v) - Number(b.v);
  return undefined;
}

export function number(v: Exclude<Value, null>): number | undefined {
  if (v.t === 'Integer' || v.t === 'Double') return v.v;
  if (v.t === 'Long') return Number(v.v);
  if (v.t === 'Decimal') return v.v.toNumber();
  return undefined;
}

/** Nulls first unless NULLS LAST, whatever the direction (case soql/018). */
export function orderCompare(a: Value, b: Value, desc: boolean, nullsLast: boolean): number {
  if (a === null || b === null) {
    if (a === b) return 0;
    return (a === null ? -1 : 1) * (nullsLast ? -1 : 1);
  }
  const c = compare(a, b) ?? 0;
  return desc ? -c : c;
}

/** LIKE: `%` any run, `_` one character, case ignored (case soql/023). */
function like(text: string, pattern: string): boolean {
  const re = pattern.replace(/\\([%_\\])|([%_])|([.*+?^${}()|[\]\\])/g, (_, esc: string, wild: string, meta: string) =>
    esc ? `\\${esc}` : wild ? (wild === '%' ? '.*' : '.') : `\\${meta}`,
  );
  return new RegExp(`^${re}$`, 'is').test(text);
}
