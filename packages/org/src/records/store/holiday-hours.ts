// What a Holiday of the setup records holds that its source or its fields do not say: the business hours it closes, the first day of its recurrence, and the time in its start date (cases dates/125, 133).

import { dateValue, NotImplementedError, type SeedRecord, type Value } from '@napex/apex-model';
import { firstOccurrence, fitting, recurrenceOf } from '../business-hours/recurrence.ts';
import type { StoredFields } from './stored-record.ts';
import { integerField, isTrue, temporalField } from './stored-row.ts';
import { unrecorded } from './unheld.ts';

const MINUTES_PER_DAY = 1440;

export const HOLIDAY_HOURS = 'BusinessHours';

export const closedHoursColumn = (names: readonly string[]): Record<typeof HOLIDAY_HOURS, string> => ({ [HOLIDAY_HOURS]: JSON.stringify(names) });

export const startWithTime = (day: number, minutes: number): number => day + minutes / MINUTES_PER_DAY;

function firstDay(fields: StoredFields): number {
  const start = temporalField(fields, 'RecurrenceStartDate');
  if (start === null) throw new NotImplementedError('a recurring Holiday of source without a RecurrenceStartDate');
  const first = firstOccurrence(fitting(recurrenceOf(fields, Math.floor(start))));
  if (first === undefined) throw new NotImplementedError('a recurring Holiday of source without a day before its end');
  return first;
}

function daysOf(fields: StoredFields): Record<string, Value> {
  if (!isTrue(fields, 'IsRecurrence')) return {};
  try {
    const first = firstDay(fields);
    return { ActivityDate: dateValue(first), RecurrenceStartDate: dateValue(startWithTime(first, integerField(fields, 'StartTimeInMinutes') ?? 0)) };
  } catch (err) {
    if (!(err instanceof NotImplementedError)) throw err;
    const held = unrecorded(err.feature);
    return { ActivityDate: held, RecurrenceStartDate: held };
  }
}

export function setupHoliday(fields: SeedRecord['fields'], hours: unknown): Pick<SeedRecord, 'fields' | 'closedHours'> {
  const days = daysOf(new Map(fields.map((f) => [f.name.toLowerCase(), f])));
  return {
    fields: [...fields.filter((f) => !(f.name in days)), ...Object.entries(days).map(([name, value]) => ({ name, value }))],
    ...(typeof hours === 'string' && { closedHours: JSON.parse(hours) as string[] }),
  };
}
