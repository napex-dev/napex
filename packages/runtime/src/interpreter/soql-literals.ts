// Interpreter: soql-literals — the values a date or datetime literal in SOQL stands for (case soql/246).

import type * as A from '@napex/parser';
import { ApexException, MS_PER_DAY, NotImplementedError, dateValue, datetimeValue, dayNumber, isoDate, type Value } from '@napex/plugin-api';

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME = /^(\d{4}-\d{2}-\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(\.\d+)?([Zz]|[+-]\d{2}:?\d{2})$/;

/** The day number of `2024-05-01`; undefined for a day the calendar does not have. */
function dayOf(text: string): number | undefined {
  const m = DATE.exec(text);
  const days = m ? dayNumber(Number(m[1]), Number(m[2]), Number(m[3])) : NaN;
  return isoDate(days) === text ? days : undefined;
}

export function dateLiteral(text: string, loc: A.Loc): Value {
  const days = dayOf(text);
  if (days === undefined) throw new NotImplementedError(`the SOQL date ${text}`, loc);
  return dateValue(days);
}

/** The instant of a datetime literal; `Z`, `+02:00` and `-0300` name its offset from GMT. */
export function datetimeLiteral(text: string, loc: A.Loc): Value {
  const m = DATETIME.exec(text);
  if (!m) throw new NotImplementedError(`the SOQL datetime ${text}`, loc);
  const [, date, hours, minutes, seconds, fraction, zone] = m;
  const days = dayOf(date!);
  if (days === undefined || Number(hours) > 23 || Number(minutes) > 59 || Number(seconds) > 59) throw new ApexException('System.QueryException', `Invalid datetime: ${text}`);
  const offset = /^z$/i.test(zone!) ? 0 : (zone![0] === '-' ? -1 : 1) * (Number(zone!.slice(1, 3)) * 60 + Number(zone!.slice(-2)));
  const time = ((Number(hours) * 60 + Number(minutes) - offset) * 60 + Number(seconds)) * 1000 + Math.round(Number(fraction ?? 0) * 1000);
  return datetimeValue(days * MS_PER_DAY + time);
}
