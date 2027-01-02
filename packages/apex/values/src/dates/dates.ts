// Calendar arithmetic on Date, Datetime and Time values, their texts and their ISO-like spellings; values are in apex-model's temporal.ts, zones in date-zones.ts, formats in date-format.ts (cases dates/*).
import { ApexException, MS_PER_DAY, NotImplementedError, civil, dayNumber, gmtDatetime, isoTime, temporalOf, type SourceLoc, type Value } from '@napex/apex-model';
import { fieldsOf } from './date-zones.ts';

export const daysInMonth = (year: number, month: number) => civil(dayNumber(year, month + 1, 1) - 1).day;

export const isLeapYear = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function addMonths(days: number, n: number): number {
  const { year, month, day } = civil(days);
  const total = year * 12 + (month - 1) + n;
  const y = Math.floor(total / 12);
  const m = total - y * 12 + 1;
  return dayNumber(y, m, Math.min(day, daysInMonth(y, m)));
}

export function builtDay(y: number, m: number, d: number, loc?: SourceLoc): number {
  const days = dayNumber(y, m, d);
  const year = civil(days).year;
  if (y < 1 || y > 9999 || year < 1 || year > 9999) throw new NotImplementedError(`a Date of ${y}-${m}-${d}, outside the years 1 to 9999`, loc);
  return days;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function javaText(v: Value): string | undefined {
  const t = temporalOf(v);
  if (!t) return undefined;
  if (t.kind === 'Time') return `${isoTime(t.key)}Z`;
  const two = (n: number) => String(n).padStart(2, '0');
  if (t.kind === 'Date') {
    const f = fieldsOf(t.key * MS_PER_DAY, 0);
    return `${DAY_NAMES[f.weekday]} ${MONTH_NAMES[f.month - 1]} ${two(f.day)} 00:00:00 GMT ${f.year}`;
  }
  const f = fieldsOf(t.key, 0);
  return (
    'java.util.GregorianCalendar[time=?,areFieldsSet=false,areAllFieldsSet=false,lenient=true,' +
    'zone=sun.util.calendar.ZoneInfo[id="GMT",offset=0,dstSavings=0,useDaylight=false,transitions=0,lastRule=null],' +
    `firstDayOfWeek=1,minimalDaysInFirstWeek=1,ERA=?,YEAR=${f.year},MONTH=${f.month - 1},WEEK_OF_YEAR=?,WEEK_OF_MONTH=?,` +
    `DAY_OF_MONTH=${f.day},DAY_OF_YEAR=?,DAY_OF_WEEK=?,DAY_OF_WEEK_IN_MONTH=?,AM_PM=?,HOUR=?,HOUR_OF_DAY=${f.hour},` +
    `MINUTE=${f.minute},SECOND=${f.second},MILLISECOND=?,ZONE_OFFSET=?,DST_OFFSET=?]`
  );
}

export function displayString(v: Value): string {
  const t = temporalOf(v)!;
  if (t.kind === 'Date') return gmtDatetime(Math.round(t.key * MS_PER_DAY));
  if (t.kind === 'Time') return `${isoTime(t.key)}Z`;
  return gmtDatetime(t.key);
}

const calendarDate = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) && y >= 1 && y <= 9999;

export function parseDate(text: string): number {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?: \d{1,2}:\d{2}:\d{2}(?!\d).*)?$/.exec(text);
  if (!m || !calendarDate(Number(m[1]), Number(m[2]), Number(m[3]))) throw new ApexException('System.TypeException', `Invalid date: ${text}`);
  return dayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function parseDatetime(text: string): number {
  const m = /^ *(\d{4})-(\d+)-(\d+) (\d+):(\d+):(\d+)/.exec(text);
  if (!m || !calendarDate(Number(m[1]), Number(m[2]), Number(m[3]))) throw new ApexException('System.TypeException', `Invalid date/time: ${text}`);
  return dayNumber(Number(m[1]), Number(m[2]), Number(m[3])) * MS_PER_DAY + ((Number(m[4]) * 60 + Number(m[5])) * 60 + Number(m[6])) * 1000;
}
