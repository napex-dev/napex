// SOQL date functions in a query: which fields each takes, what it may be compared with, and its value (cases soql/130-132, 245, 567-573, tests/Tst_DateFunction*).

import { ApexException, MS_PER_DAY, NotImplementedError, civil, dateCallPath, dateCallRefusal, dateFunctionOf, dateGroupingRefusal, dateValue, dayNumber, integer, temporalOf, type DateCall, type FieldDescribe, type QueryCondition, type Value } from '@napex/apex-model';
import { offsetAt } from '@napex/apex-values';
import { fiscalYearStartsInJanuary, runningTimeZone } from '../../records/index.ts';
import type { Asking } from '../querier.ts';
import { uncatchable } from './errors.ts';

const MS_PER_HOUR = 3_600_000;
const DAYS_PER_WEEK = 7;
const MONTHS_PER_QUARTER = 3;

type Comparison = Extract<QueryCondition, { kind: 'compare' }>;

const shown = (call: DateCall): string => dateCallPath(call)[0]!;

const refused = (message: string) => new ApexException('System.QueryException', message);

function knownField(at: Asking, call: DateCall, f: FieldDescribe | undefined): FieldDescribe {
  if (!f) throw new NotImplementedError(`${call.fn.toUpperCase()} of a field the schema does not list`, at.loc, 'project-data');
  return f;
}

export function checkDateCall(at: Asking, call: DateCall, f: FieldDescribe | undefined): void {
  const refusal = dateCallRefusal(call, knownField(at, call, f));
  if (refusal) throw refused(refusal);
}

export function checkDateGrouping(at: Asking, call: DateCall, f: FieldDescribe | undefined): void {
  const refusal = dateGroupingRefusal(call, knownField(at, call, f));
  if (refusal) throw uncatchable(refusal);
}

export function checkSortedOrHeldCall(at: Asking, call: DateCall, f: FieldDescribe | undefined): void {
  const field = knownField(at, call, f);
  if (dateCallRefusal(call, field)) throw new NotImplementedError(`ORDER BY or HAVING with ${call.fn.toUpperCase()} of ${field.name}, a ${field.type} field`, at.loc);
}

const ORDERINGS = new Set(['<', '>', '<=', '>=']);

export function checkDateConditions(at: Asking, c: QueryCondition, clause: 'where' | 'having'): void {
  if (c.kind === 'not') return checkDateConditions(at, c.item, clause);
  if (c.kind !== 'compare') return c.items.forEach((item) => checkDateConditions(at, item, clause));
  const call = c.fn ? undefined : dateFunctionOf(c.path);
  if (call) checkCompared(at, c, call, clause);
}

function checkCompared(at: Asking, c: Comparison, call: DateCall, clause: 'where' | 'having'): void {
  if (c.op === 'like') throw refused('like operator only valid on string field');
  if (c.semiJoin) throw new NotImplementedError(`${shown(call)} compared with a subquery`, at.loc);
  const wanted = call.fn === 'day_only' ? 'Date' : 'Integer';
  const misfit = () => refused(`value of filter criterion for expression ${shown(call)} must be of type ${wanted.toLowerCase()} and should not be enclosed in quotes`);
  if (!Array.isArray(c.value) && (c.value?.t === 'Period' || c.value?.t === 'LastNDays')) {
    if (wanted !== 'Date') throw misfit();
    if (call.converted && !(clause === 'where' && isToday(c))) throw new NotImplementedError('DAY_ONLY(convertTimezone()) compared with a date literal other than = TODAY in WHERE', at.loc);
    return;
  }
  if (c.value === null && ORDERINGS.has(c.op)) {
    if (c.literal) throw refused('invalid operator');
    throw new NotImplementedError(`${shown(call)} ordered against a null variable`, at.loc);
  }
  for (const v of Array.isArray(c.value) ? c.value : [c.value]) {
    if (v === null) continue;
    const type = temporalOf(v)?.kind ?? (v.t === 'Ref' ? undefined : v.t);
    if (type === wanted) continue;
    if (c.literal || c.temporalLiteral) throw misfit();
    if (!type) throw new NotImplementedError(`${shown(call)} compared with a variable that is neither a number, a text nor a date`, at.loc);
    throw refused(`Invalid bind expression type of ${type} for column of type ${wanted}`);
  }
}

const isToday = (c: Comparison): boolean => c.op === '=' && !Array.isArray(c.value) && c.value?.t === 'Period' && c.value.unit === 'day' && c.value.from === 0 && c.value.to === 0;

export function comparedPath(c: Comparison): string[] {
  if (!isToday(c)) return c.path;
  const call = dateFunctionOf(c.path);
  return call?.converted ? dateCallPath({ ...call, converted: false }) : c.path;
}

export function dateFunctionValue(at: Asking, { fn, converted }: DateCall, value: Value): Value {
  const t = value === null ? undefined : temporalOf(value);
  if (!t) return null;
  const ms = t.kind === 'Date' ? t.key * MS_PER_DAY : t.key + (converted && t.kind === 'Datetime' ? offsetAt(runningTimeZone(at.run, at.loc), t.key) : 0);
  const day = Math.floor(ms / MS_PER_DAY);
  const { year, month, day: dayInMonth } = civil(day);
  const dayInYear = day - dayNumber(year, 1, 1) + 1;
  if (fn.startsWith('fiscal_') && !fiscalYearStartsInJanuary(at.run)) throw new NotImplementedError(`${fn.toUpperCase()} with a fiscal year that does not start in January`, at.loc);
  switch (fn) {
    case 'calendar_year':
    case 'fiscal_year':
      return integer(year);
    case 'calendar_quarter':
    case 'fiscal_quarter':
      return integer(Math.ceil(month / MONTHS_PER_QUARTER));
    case 'calendar_month':
    case 'fiscal_month':
      return integer(month);
    case 'day_in_month':
      return integer(dayInMonth);
    case 'day_in_week':
      return integer(new Date(ms).getUTCDay() + 1);
    case 'day_in_year':
      return integer(dayInYear);
    case 'week_in_month':
      return integer(Math.ceil(dayInMonth / DAYS_PER_WEEK));
    case 'week_in_year':
      return integer(Math.ceil(dayInYear / DAYS_PER_WEEK));
    case 'hour_in_day':
      return integer(Math.floor((ms - day * MS_PER_DAY) / MS_PER_HOUR));
    case 'day_only':
      return dateValue(day);
  }
}
