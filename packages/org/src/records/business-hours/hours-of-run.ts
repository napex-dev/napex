// The business hours of a run by Id, with the holidays linked to them: read from the BusinessHours and Holiday rows (cases dates/126, 127, 131, 132).

import { ApexException, MS_PER_DAY, NotImplementedError, idSuffix, isId18, isIdText, temporalOf, type SourceLoc, type Value } from '@napex/apex-model';
import { rowsNamed } from '../store/held-store.ts';
import type { OrgRun } from '../run/run-state.ts';
import type { StoredRecord } from '../store/stored-record.ts';
import { stringField } from '../store/stored-row.ts';
import { WHOLE_DAY, type Holiday, type Hours } from './calculation.ts';
import { INSTANCES, MONTHS, RECURRENCE_TYPES, type Recurrence } from './recurrence.ts';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MS_PER_MINUTE = 60_000;
const NOT_FOUND = 'BusinessHours record not found.This may indicate: 1) Invalid BusinessHours ID, 2) Data corruption, or 3) Missing setup.';

type Fields = StoredRecord['fields'];

const valueOf = (fields: Fields, name: string): Value => fields.get(name.toLowerCase())?.value ?? null;
const temporal = (fields: Fields, name: string): number | null => temporalOf(valueOf(fields, name))?.key ?? null;
const number = (fields: Fields, name: string): number | null => {
  const value = valueOf(fields, name);
  return value?.t === 'Integer' ? value.v : null;
};
const isTrue = (fields: Fields, name: string): boolean => valueOf(fields, name)?.v === true;
const sameName = <T extends string>(names: readonly T[], text: string | null): T | null => names.find((n) => n.toLowerCase() === text?.toLowerCase()) ?? null;

export function hoursClosedBy(run: OrgRun, holiday: StoredRecord, loc: SourceLoc): readonly string[] {
  const seeded = run.host.orgData().find((r) => r.sobject === 'Holiday' && r.id === holiday.id);
  if (!seeded) return [];
  if (!seeded.closes) throw new NotImplementedError(`which business hours the seeded Holiday ${stringField(holiday.fields, 'Name')} closes`, loc);
  return seeded.closes;
}

export function recurrenceOf(fields: Fields, start: number, loc?: SourceLoc): Recurrence {
  const type = sameName(RECURRENCE_TYPES, stringField(fields, 'RecurrenceType'));
  if (!type) throw new NotImplementedError('a recurring Holiday without a RecurrenceType', loc);
  const month = sameName(MONTHS, stringField(fields, 'RecurrenceMonthOfYear'));
  return {
    type,
    start,
    end: temporal(fields, 'RecurrenceEndDateOnly'),
    interval: number(fields, 'RecurrenceInterval'),
    weekdays: number(fields, 'RecurrenceDayOfWeekMask'),
    dayOfMonth: number(fields, 'RecurrenceDayOfMonth'),
    instance: sameName(INSTANCES, stringField(fields, 'RecurrenceInstance')),
    month: month && MONTHS.indexOf(month) + 1,
  };
}

function holidayOf({ fields }: StoredRecord, loc: SourceLoc): Holiday {
  const day = temporal(fields, 'ActivityDate');
  if (day === null) throw new NotImplementedError('business hours closed by a Holiday without an ActivityDate', loc);
  const [from, to] = [number(fields, 'StartTimeInMinutes'), number(fields, 'EndTimeInMinutes')];
  return {
    on: isTrue(fields, 'IsRecurrence') ? recurrenceOf(fields, day, loc) : day,
    closed: isTrue(fields, 'IsAllDay') || from === null || to === null ? WHOLE_DAY : [from * MS_PER_MINUTE, to * MS_PER_MINUTE],
  };
}

export function businessHoursOf(run: OrgRun, id: string, loc: SourceLoc): Hours {
  if (isIdText(id) && id.length === 18 && !isId18(id)) throw new ApexException('System.MathException', `invalid id: ${id}`);
  const wanted = id.length === 15 ? id + idSuffix(id) : id;
  const row = rowsNamed(run, 'BusinessHours').find((r) => r.id === wanted);
  if (!row) throw new ApexException('System.MathException', NOT_FOUND);
  const name = stringField(row.fields, 'Name') ?? '';
  const zone = stringField(row.fields, 'TimeZoneSidKey');
  if (zone === null) throw new NotImplementedError(`the business hours ${name} without a time zone`, loc);
  const week = DAYS.map((day) => {
    const [from, to] = [temporal(row.fields, `${day}StartTime`), temporal(row.fields, `${day}EndTime`)];
    return from === null || to === null ? null : ([from, to || MS_PER_DAY] as const);
  });
  const holidays = run.host.sobject('Holiday') ? rowsNamed(run, 'Holiday') : [];
  return { zone, week, holidays: holidays.filter((h) => hoursClosedBy(run, h, loc).includes(name)).map((h) => holidayOf(h, loc)) };
}
