// Date.parse and Datetime.parse: the user's locale spelling of a date and a time, only en_US recorded (case dates/071).

import { ApexException, NotImplementedError, MS_PER_DAY, civil, dayNumber, nowMs, type NativeContext } from '@napex/plugin-api';

function usLocale(ctx: NativeContext, method: string): void {
  const locale = ctx.user().locale;
  if (locale !== 'en_US') throw new NotImplementedError(`${method} in the locale ${locale}`, ctx.loc);
}

/** The day number of `M/d/yyyy` parts; a two-digit year is the one within 80 years back and 20 ahead, as Java reads it. */
function usDay(ctx: NativeContext, month: string, day: string, year: string): number | undefined {
  if (year.length !== 2 && year.length !== 4) throw new NotImplementedError(`a date with the year ${year}`, ctx.loc);
  let y = Number(year);
  if (year.length === 2) {
    const first = civil(Math.floor(nowMs() / MS_PER_DAY)).year - 80;
    y += Math.floor(first / 100) * 100;
    if (y < first) y += 100;
  }
  const days = dayNumber(y, Number(month), Number(day));
  const back = civil(days);
  return back.year === y && back.month === Number(month) && back.day === Number(day) ? days : undefined;
}

export function parseUsDate(ctx: NativeContext, text: string): number {
  usLocale(ctx, 'Date.parse');
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d+)$/.exec(text);
  const days = m ? usDay(ctx, m[1]!, m[2]!, m[3]!) : undefined;
  if (days === undefined) throw new ApexException('System.TypeException', `Invalid date: ${text}`);
  return days;
}

/** Local wall clock milliseconds of `M/d/yyyy, h:mm a`, the spelling `Datetime.format()` writes. */
export function parseUsDatetime(ctx: NativeContext, text: string): number {
  usLocale(ctx, 'Datetime.parse');
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d+), (\d{1,2}):(\d{2}) (AM|PM)$/.exec(text);
  const days = m ? usDay(ctx, m[1]!, m[2]!, m[3]!) : undefined;
  if (!m || days === undefined) throw new ApexException('System.TypeException', `Invalid date/time: ${text}`);
  const [hour, minute] = [Number(m[4]), Number(m[5])];
  if (hour < 1 || hour > 12 || minute > 59) throw new NotImplementedError(`Datetime.parse of '${text}'`, ctx.loc);
  return days * MS_PER_DAY + (((hour % 12) + (m[6] === 'PM' ? 12 : 0)) * 60 + minute) * 60_000;
}
