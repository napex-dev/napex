// Date and Datetime format patterns for dates.ts (cases dates/*): the Java SimpleDateFormat subset and the locale's default patterns.

import { NotImplementedError, civil, dayNumber, zeroPad as pad, type NativeContext } from '@napex/plugin-api';
import { fieldsOf, offsetAt, zoneName } from './date-zones.ts';

/**
 * A Java SimpleDateFormat subset: y M d E u H h m s S a z Z and quoted text. A
 * letter outside it, or a count the cases do not show, is a gap.
 */
export function formatPattern(ctx: NativeContext, pattern: string, ms: number, tz: string): string {
  const f = fieldsOf(ms, offsetAt(tz, ms));
  let out = '';
  for (let i = 0; i < pattern.length; ) {
    const c = pattern[i]!;
    if (c === "'") {
      if (pattern[i + 1] === "'") {
        out += "'";
        i += 2;
        continue;
      }
      const end = pattern.indexOf("'", i + 1);
      if (end < 0) throw new NotImplementedError(`the date pattern ${pattern}, which has an unclosed quote`, ctx.loc);
      out += pattern.slice(i + 1, end);
      i = end + 1;
      continue;
    }
    if (!/[A-Za-z]/.test(c)) {
      out += c;
      i++;
      continue;
    }
    let n = 1;
    while (pattern[i + n] === c) n++;
    i += n;
    const unsupported = () => new NotImplementedError(`the date pattern letter ${c.repeat(n)}`, ctx.loc);
    switch (c) {
      case 'y':
        out += n === 2 ? pad(f.year % 100) : pad(f.year, n);
        break;
      // The week year and week of the year, of weeks that start on Sunday, the first holding 1 January (case tests/Tst_UserLocaleDates).
      case 'Y':
        out += n === 2 ? pad(weekOf(f.days, f.weekday).year % 100) : pad(weekOf(f.days, f.weekday).year, n);
        break;
      case 'w':
        out += pad(weekOf(f.days, f.weekday).week, n);
        break;
      case 'M':
        if (n > 2) throw unsupported();
        out += pad(f.month, n);
        break;
      case 'd':
        out += pad(f.day, n);
        break;
      case 'E': {
        // English day names (case tests/Tst_CronNextFire); the names of another locale are not recorded.
        if (ctx.user().locale !== 'en_US') throw unsupported();
        const name = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][f.weekday]!;
        out += n > 3 ? name : name.slice(0, 3);
        break;
      }
      case 'u':
        // Day number of the week, Monday = 1 ... Sunday = 7; not locale-dependent (case dates/005).
        out += pad(f.weekday === 0 ? 7 : f.weekday, n);
        break;
      case 'H':
        out += pad(f.hour, n);
        break;
      case 'h':
        out += pad(f.hour % 12 === 0 ? 12 : f.hour % 12, n);
        break;
      case 'm':
        out += pad(f.minute, n);
        break;
      case 's':
        out += pad(f.second, n);
        break;
      case 'S':
        out += pad(f.ms, n);
        break;
      case 'a':
        out += f.hour < 12 ? 'AM' : 'PM';
        break;
      case 'z':
        if (n > 3) throw unsupported();
        out += zoneName(tz, ms, ctx);
        break;
      case 'Z': {
        const off = offsetAt(tz, ms) / 60_000;
        out += `${off < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(off) / 60))}${pad(Math.abs(off) % 60)}`;
        break;
      }
      default:
        throw unsupported();
    }
  }
  return out;
}

/** A week belongs to the year of its Saturday, in en_US and da_DK alike (case tests/Tst_UserLocaleDates). */
function weekOf(days: number, weekday: number): { year: number; week: number } {
  const year = civil(days + 6 - weekday).year;
  const newYear = dayNumber(year, 1, 1);
  const firstSunday = newYear - (((newYear + 4) % 7) + 7) % 7;
  return { year, week: Math.floor((days - firstSunday) / 7) + 1 };
}

/** The locale's pattern for format() (Datetime), formatLong() and Date.format(). */
export function localePattern(ctx: NativeContext, kind: 'date' | 'datetime' | 'long'): string {
  const locale = ctx.user().locale;
  if (locale === 'da_DK') return kind === 'date' ? 'dd.MM.yyyy' : kind === 'datetime' ? 'dd.MM.yyyy HH.mm' : 'dd.MM.yyyy HH.mm.ss z';
  if (locale === 'en_US' && kind !== 'long') return kind === 'date' ? 'M/d/yyyy' : 'M/d/yyyy, h:mm a';
  throw new NotImplementedError(`${kind === 'long' ? 'formatLong' : 'format'} in the locale ${locale}`, ctx.loc);
}
