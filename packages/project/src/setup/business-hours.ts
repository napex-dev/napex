// Business hours and holidays of source (`settings/BusinessHours.settings-meta.xml`) as the BusinessHours and Holiday rows a deploy of them leaves (cases dates/121, 125, 129).

import { MS_PER_DAY } from '@napex/apex-model';
import { closedHoursColumn } from '@napex/org/records';
import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { parseIsoTime } from '@napex/apex-values';
import type { SetupBuilder } from './setup-users.ts';

type Row = Record<string, string | number | boolean | null>;

export const BUSINESS_HOURS_SETTINGS = 'BusinessHours';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MS_PER_MINUTE = 60_000;

function hoursRow(entry: XmlNode): Row {
  const day = (name: string, end: 'StartTime' | 'EndTime') => childText(entry, `${name.toLowerCase()}${end}`) ?? null;
  return {
    Name: childText(entry, 'name') ?? '',
    IsActive: childText(entry, 'active') === 'true',
    IsDefault: childText(entry, 'default') === 'true',
    TimeZoneSidKey: childText(entry, 'timeZoneId') ?? null,
    ...Object.fromEntries(DAYS.flatMap((name) => [[`${name}StartTime`, day(name, 'StartTime')], [`${name}EndTime`, day(name, 'EndTime')]])),
  };
}

function minutesOf(entry: XmlNode, name: string): number | null {
  const ms = parseIsoTime(childText(entry, name) ?? '');
  return ms === undefined ? null : (ms % MS_PER_DAY) / MS_PER_MINUTE;
}

function holidayRow(entry: XmlNode): Row {
  const number = (name: string) => (childText(entry, name) === undefined ? null : Number(childText(entry, name)));
  const days = childrenNamed(entry, 'recurrenceDayOfWeek').map((node) => 1 << DAYS.indexOf(node.text.trim()));
  const [from, to] = [minutesOf(entry, 'startTime'), minutesOf(entry, 'endTime')];
  return {
    Name: childText(entry, 'name') ?? '',
    Description: childText(entry, 'description') ?? null,
    ActivityDate: childText(entry, 'activityDate') ?? null,
    IsAllDay: from === null && to === null,
    StartTimeInMinutes: from,
    EndTimeInMinutes: to,
    IsRecurrence: childText(entry, 'isRecurring') === 'true',
    RecurrenceType: childText(entry, 'recurrenceType') ?? null,
    RecurrenceStartDate: childText(entry, 'recurrenceStartDate') ?? null,
    RecurrenceEndDateOnly: childText(entry, 'recurrenceEndDate') ?? null,
    RecurrenceInterval: number('recurrenceInterval'),
    RecurrenceDayOfWeekMask: days.length ? days.reduce((mask, day) => mask | day) : null,
    RecurrenceDayOfMonth: number('recurrenceDayOfMonth'),
    RecurrenceInstance: childText(entry, 'recurrenceInstance') ?? null,
    RecurrenceMonthOfYear: childText(entry, 'recurrenceMonthOfYear') ?? null,
    ...closedHoursColumn(childrenNamed(entry, 'businessHours').map((node) => node.text.trim())),
  };
}

export function addBusinessHours({ add, idOf, find, rows }: SetupBuilder, settings: XmlNode): void {
  for (const row of childrenNamed(settings, 'businessHours').map(hoursRow)) {
    if (row.IsDefault) for (const held of rows('BusinessHours')) held.IsDefault = false;
    const held = find('BusinessHours', 'Name', String(row.Name));
    if (held) Object.assign(held, row);
    else add('BusinessHours', { Id: idOf('01m'), ...row });
  }
  for (const entry of childrenNamed(settings, 'holidays')) add('Holiday', { Id: idOf('0C0'), ...holidayRow(entry) });
}
