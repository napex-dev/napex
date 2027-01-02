// The business hours of a run by Id, with the holidays linked to them: read from the BusinessHours and Holiday rows (cases dates/126, 127, 131, 132).

import { ApexException, MS_PER_DAY, NotImplementedError, idSuffix, isId18, isIdText, type SourceLoc } from '@napex/apex-model';
import { rowsNamed } from '../store/held-store.ts';
import type { OrgRun } from '../run/run-state.ts';
import type { StoredRecord } from '../store/stored-record.ts';
import { fieldValue, integerField, isTrue, stringField, temporalField } from '../store/stored-row.ts';
import { gapOfHeld } from '../store/unheld.ts';
import { WHOLE_DAY, type Holiday, type Hours } from './calculation.ts';
import { fitting, recurrenceOf } from './recurrence.ts';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MS_PER_MINUTE = 60_000;
const NOT_FOUND = 'BusinessHours record not found.This may indicate: 1) Invalid BusinessHours ID, 2) Data corruption, or 3) Missing setup.';

export function hoursClosedBy(run: OrgRun, holiday: StoredRecord, loc: SourceLoc): readonly string[] {
  const seeded = run.host.orgData().find((r) => r.sobject === 'Holiday' && r.id === holiday.id);
  if (!seeded) return [];
  if (!seeded.closedHours) throw new NotImplementedError(`which business hours the seeded Holiday ${stringField(holiday.fields, 'Name')} closes`, loc);
  return seeded.closedHours;
}

function closedTime({ fields }: StoredRecord, loc: SourceLoc): Holiday['closed'] {
  if (isTrue(fields, 'IsAllDay')) return WHOLE_DAY;
  const [from, to] = [integerField(fields, 'StartTimeInMinutes'), integerField(fields, 'EndTimeInMinutes')];
  if (from === null || to === null) throw new NotImplementedError('business hours closed by a Holiday that is not all day and lacks a start or an end', loc);
  if (to <= from) throw new NotImplementedError('business hours closed by a Holiday that does not end after it starts', loc);
  return [from * MS_PER_MINUTE, to * MS_PER_MINUTE];
}

function holidayOf(holiday: StoredRecord, loc: SourceLoc): Holiday {
  const { fields } = holiday;
  const gap = gapOfHeld('Holiday', 'ActivityDate', fieldValue(fields, 'ActivityDate'));
  if (gap) throw new NotImplementedError(gap, loc);
  const day = temporalField(fields, 'ActivityDate');
  if (day === null) throw new NotImplementedError('business hours closed by a Holiday without an ActivityDate', loc);
  return { on: isTrue(fields, 'IsRecurrence') ? fitting(recurrenceOf(fields, day, loc), loc) : day, closed: closedTime(holiday, loc) };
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
    const [from, to] = [temporalField(row.fields, `${day}StartTime`), temporalField(row.fields, `${day}EndTime`)];
    return from === null || to === null ? null : ([from, to || MS_PER_DAY] as const);
  });
  const holidays = run.host.sobject('Holiday') ? rowsNamed(run, 'Holiday') : [];
  return { zone, week, holidays: holidays.filter((h) => hoursClosedBy(run, h, loc).includes(name)).map((h) => holidayOf(h, loc)) };
}
