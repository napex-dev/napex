// The days a recurring holiday falls on: the pattern of its type, counted from its first day (cases dates/125, 129-131).

import { NotImplementedError, civil, dayNumber } from '@napex/apex-model';

export const RECURRENCE_TYPES = ['RecursDaily', 'RecursEveryWeekday', 'RecursWeekly', 'RecursMonthly', 'RecursMonthlyNth', 'RecursYearly', 'RecursYearlyNth'] as const;
export const INSTANCES = ['First', 'Second', 'Third', 'Fourth', 'Last'] as const;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

export interface Recurrence {
  type: (typeof RECURRENCE_TYPES)[number];
  start: number;
  end: number | null;
  interval: number | null;
  weekdays: number | null;
  dayOfMonth: number | null;
  instance: (typeof INSTANCES)[number] | null;
  month: number | null;
}

const LONGEST_WAIT_DAYS = 366 * 2;

export const weekday = (day: number): number => (((day + 4) % 7) + 7) % 7;

const sundayWeek = (day: number): number => Math.floor((day + 4) / 7);

const lastOfMonth = (day: number): number => {
  const { year, month } = civil(day);
  return civil(dayNumber(year, month + 1, 0)).day;
};

const monthCount = (day: number): number => {
  const { year, month } = civil(day);
  return year * 12 + month;
};

const onWeekday = (r: Recurrence, day: number): boolean => ((r.weekdays! >> weekday(day)) & 1) === 1;

const onDayOfMonth = (r: Recurrence, day: number): boolean => civil(day).day === Math.min(r.dayOfMonth!, lastOfMonth(day));

const inMonth = (r: Recurrence, day: number): boolean => civil(day).month === r.month;

function onNthWeekday(r: Recurrence, day: number): boolean {
  if (r.weekdays! & (r.weekdays! - 1)) throw new NotImplementedError(`a ${r.type} holiday on more than one day of the week`);
  if (!onWeekday(r, day)) return false;
  const date = civil(day).day;
  return r.instance === 'Last' ? date + 7 > lastOfMonth(day) : Math.ceil(date / 7) === INSTANCES.indexOf(r.instance!) + 1;
}

const PATTERN: Record<Recurrence['type'], (r: Recurrence, day: number) => boolean> = {
  RecursDaily: () => true,
  RecursEveryWeekday: onWeekday,
  RecursWeekly: onWeekday,
  RecursMonthly: onDayOfMonth,
  RecursMonthlyNth: onNthWeekday,
  RecursYearly: (r, day) => inMonth(r, day) && onDayOfMonth(r, day),
  RecursYearlyNth: (r, day) => inMonth(r, day) && onNthWeekday(r, day),
};

const PERIOD: Partial<Record<Recurrence['type'], (day: number) => number>> = {
  RecursDaily: (day) => day,
  RecursWeekly: sundayWeek,
  RecursMonthly: monthCount,
  RecursMonthlyNth: monthCount,
};

export function recursOn(r: Recurrence, day: number): boolean {
  if (day < r.start || (r.end !== null && day > r.end)) return false;
  const period = PERIOD[r.type];
  return (!period || (period(day) - period(r.start)) % r.interval! === 0) && PATTERN[r.type](r, day);
}

export function firstOccurrence(r: Recurrence): number | undefined {
  const last = Math.min(r.end ?? Infinity, r.start + LONGEST_WAIT_DAYS);
  for (let day = r.start; day <= last; day++) if (PATTERN[r.type](r, day)) return day;
  return undefined;
}
