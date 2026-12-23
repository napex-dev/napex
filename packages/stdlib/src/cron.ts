// Next fire time of a Quartz cron expression (cases tests/Tst_B3_AsyncJobRows, tests/Tst_B4_CronTimeZone, tests/Tst_CronNextFire).

import { MS_PER_DAY } from '@napex/plugin-api';
import { localToUtc, offsetAt } from './dates.ts';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/** A value of a field: a number, or a month or weekday name (`MON` is 2, `JAN` is 1). */
function value(text: string, names: string[], first: number): number | null {
  if (/^\d+$/.test(text)) return Number(text);
  const i = names.indexOf(text.toUpperCase());
  return i < 0 ? null : i + first;
}

/**
 * The values of a field within [min, max]: `*`, `?`, a number, a name, a range `a-b`, a step `a/n` or `*\/n`, and
 * lists of them. Null for what is not read: `L`, `W`, `#` and anything malformed.
 */
function values(field: string, min: number, max: number, names: string[] = [], first = min): Set<number> | null {
  const out = new Set<number>();
  for (const part of field.split(',')) {
    const [range, stepText, extra] = part.split('/');
    if (extra !== undefined || (stepText !== undefined && !/^[1-9]\d*$/.test(stepText))) return null;
    const step = stepText === undefined ? 1 : Number(stepText);
    let lo: number | null;
    let hi: number | null;
    if (range === '*' || range === '?') [lo, hi] = [min, max];
    else {
      const [a, b, more] = range!.split('-');
      if (more !== undefined || a === undefined) return null;
      lo = value(a, names, first);
      // `5/10` runs from 5 to the top; `5` alone is just 5.
      hi = b !== undefined ? value(b, names, first) : stepText !== undefined ? max : lo;
    }
    if (lo === null || hi === null || lo < min || hi > max || lo > hi) return null;
    for (let n = lo; n <= hi; n += step) out.add(n);
  }
  return out;
}

/** The year, month (1-12) and day of a day count since 1970-01-01. */
function civil(days: number): { year: number; month: number; day: number } {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day };
}

const daysIn = (year: number, month: number) => [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]!;

/** How far ahead a match is looked for: a yearly job on 29 February needs 8 years. */
const HORIZON_DAYS = 366 * 8;

/**
 * The first instant after `after` the expression fires, read in the time zone `tz` of the user who schedules it (02:30
 * is 10:30Z for a Los Angeles user in winter, 17:30Z for Tokyo). Fields can be `*`, `?`, numbers, names, ranges, steps
 * and lists, and the day of month can be `L`, the last day. Null where the shape is not read (`W`, `#`, `5L`, a
 * malformed expression) or nothing matches within eight years.
 */
export function nextFireTime(cron: string, after: number, tz: string): number | null {
  // Fields past the seventh are ignored (case tests/Tst_CronInvalid tooManyFields).
  const f = cron.trim().split(/\s+/).slice(0, 7);
  if (f.length < 6) return null;
  const sec = values(f[0]!, 0, 59);
  const min = values(f[1]!, 0, 59);
  const hour = values(f[2]!, 0, 23);
  const lastOfMonth = f[3] === 'L';
  const dom = lastOfMonth ? new Set<number>() : values(f[3]!, 1, 31);
  const month = values(f[4]!, 1, 12, MONTHS, 1);
  const dow = values(f[5]!, 1, 7, WEEKDAYS, 1);
  const year = f[6] === undefined ? new Set<number>() : values(f[6], 1970, 2199);
  if (!sec || !min || !hour || !dom || !month || !dow || !year) return null;
  const anyDom = f[3] === '*' || f[3] === '?';
  const anyDow = f[5] === '*' || f[5] === '?';
  const times = [...hour].flatMap((h) => [...min].flatMap((m) => [...sec].map((s) => ((h * 60 + m) * 60 + s) * 1000))).sort((a, b) => a - b);
  const today = Math.floor((after + offsetAt(tz, after)) / MS_PER_DAY);
  const search = (from: number, to: number): number | null => {
    for (let day = from; day <= to; day++) {
      const date = civil(day);
      if (!month.has(date.month) || (f[6] !== undefined && !year.has(date.year))) continue;
      const domOk = lastOfMonth ? date.day === daysIn(date.year, date.month) : dom.has(date.day);
      const dowOk = dow.has(((day + 4) % 7 + 7) % 7 + 1);
      // Quartz wants one of the two day fields to be `?`; when both are given, either one matching fires.
      if (!(anyDom || anyDow ? domOk && dowOk : domOk || dowOk)) continue;
      for (const t of times) {
        const instant = localToUtc(tz, day * MS_PER_DAY + t);
        if (instant > after) return instant;
      }
    }
    return null;
  };
  // Years listed by number are looked at one at a time from this year on, however far off (cases tests/Tst_CronYear: 2090, 2099, 2100).
  if (f[6] !== undefined && f[6] !== '*' && f[6] !== '?') {
    for (const y of [...year].sort((a, b) => a - b).filter((y) => y >= civil(today).year).slice(0, 5)) {
      const found = search(Math.max(today, Math.floor(Date.UTC(y, 0, 1) / MS_PER_DAY)), Math.floor(Date.UTC(y, 11, 31) / MS_PER_DAY));
      if (found !== null) return found;
    }
    return null;
  }
  return search(today, today + HORIZON_DAYS);
}
