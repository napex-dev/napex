// SOQL date literals: LAST_N_DAYS and the relative periods, resolved once per query in the running user's zone and tested against a value (cases soql/003, 150, 159).

import { MS_PER_DAY, NotImplementedError, civil, dayNumber, temporalOf, type QueryOp, type QueryOperand, type Value } from '@napex/apex-model';
import { localToUtc, offsetAt } from '@napex/apex-values';
import { weekStart, runningTimeZone } from '../../records/index.ts';
import type { Asking } from '../querier.ts';

type LastNDays = Extract<QueryOperand, { t: 'LastNDays' }>;
const ranges = new WeakMap<LastNDays, { today: number; midnight: number }>();

export function lastNDays(at: Asking, literal: LastNDays, op: QueryOp, value: Value): boolean {
  if (value === null) return op === '!=';
  const t = temporalOf(value);
  if (!t || t.kind === 'Time') throw new NotImplementedError('LAST_N_DAYS on a non-date field', at.loc);
  let range = ranges.get(literal);
  if (!range) {
    const zone = runningTimeZone(at.run, at.loc);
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
    default: throw new NotImplementedError(`the SOQL operator ${op} with LAST_N_DAYS`, at.loc);
  }
}

type Period = Extract<QueryOperand, { t: 'Period' }>;
const days = new WeakMap<Period, { first: number; last: number; start: number; end: number }>();

function spanOf(at: Asking, { unit, from, to }: Period, today: number): { first: number; last: number } {
  if (unit === 'day') return { first: today + from, last: today + to };
  if (unit === 'week') {
    const start = today - ((((today + 4) % 7) - weekStart(at.run, at.loc) + 7) % 7);
    return { first: start + 7 * from, last: start + 7 * to + 6 };
  }
  const { year, month } = civil(today);
  if (unit === 'year') return { first: dayNumber(year + from, 1, 1), last: dayNumber(year + to + 1, 1, 1) - 1 };
  const length = unit === 'month' ? 1 : 3;
  const start = month - ((month - 1) % length);
  return { first: dayNumber(year, start + length * from, 1), last: dayNumber(year, start + length * (to + 1), 1) - 1 };
}

export function periodLiteral(at: Asking, literal: Period, op: QueryOp, value: Value): boolean {
  if (value === null) return op === '!=';
  const t = temporalOf(value);
  if (!t || t.kind === 'Time') throw new NotImplementedError(`${literal.name} on a non-date field`, at.loc);
  let day = days.get(literal);
  if (!day) {
    const zone = runningTimeZone(at.run, at.loc);
    const span = spanOf(at, literal, Math.floor((literal.now + offsetAt(zone, literal.now)) / MS_PER_DAY));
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
    default: throw new NotImplementedError(`the SOQL operator ${op} with ${literal.name}`, at.loc);
  }
}

