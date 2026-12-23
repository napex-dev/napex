// Date, Datetime and Time (cases dates/*). Values live in plugin-api's
// temporal.ts; here are the classes. Time zones are in date-zones.ts, formats in date-format.ts.
// What the cases do not show is a NotImplementedError, never a guess.

import {
  ApexException,
  MS_PER_DAY,
  NotImplementedError,
  boolean,
  civil,
  dateValue,
  datetimeValue,
  dayNumber,
  definePlugin,
  integer,
  isoDate,
  nullArgument,
  isoTime,
  gmtDatetime,
  long,
  nowMs,
  readClock,
  string,
  sameSecond,
  temporalEquals,
  temporalOf,
  timeValue,
  type NativeContext,
  type TemporalKind,
  type Value,
} from '@napex/plugin-api';
import { fieldsOf, localToUtc, offsetAt, type Fields } from './date-zones.ts';
import { formatPattern, localePattern } from './date-format.ts';
import { parseUsDate, parseUsDatetime } from './dates-parse.ts';
import { immutableCopy } from './native-copy.ts';

const int = (v: Value | undefined): number => {
  if (v === null || v === undefined) throw nullArgument();
  return Number((v as { v: number | bigint }).v);
};
const str = (v: Value | undefined): string => {
  if (v === null || v === undefined) throw nullArgument();
  return (v as { v: string }).v;
};

function self(v: Value, kind: TemporalKind): number {
  const t = temporalOf(v);
  if (!t || t.kind !== kind) throw new Error(`expected a ${kind}`);
  return t.key;
}
function arg(v: Value | undefined, kind: TemporalKind): number {
  if (v === null || v === undefined) throw nullArgument();
  return self(v, kind);
}

// ---------- Calendar ----------

const daysInMonth = (year: number, month: number) => civil(dayNumber(year, month + 1, 1) - 1).day;
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** A day number after adding months: the day clamps to the month's end (case dates/001). */
function addMonths(days: number, n: number): number {
  const { year, month, day } = civil(days);
  const total = year * 12 + (month - 1) + n;
  const y = Math.floor(total / 12);
  const m = total - y * 12 + 1;
  return dayNumber(y, m, Math.min(day, daysInMonth(y, m)));
}

/** A month or day out of range carries into the next unit: month 0 is last December, day 0 the month before's last (case dates/071). */
function builtDay(ctx: NativeContext, y: number, m: number, d: number): number {
  const days = dayNumber(y, m, d);
  const year = civil(days).year;
  if (y < 1 || y > 9999 || year < 1 || year > 9999) throw new NotImplementedError(`a Date of ${y}-${m}-${d}, outside the years 1 to 9999`, ctx.loc);
  return days;
}

// ---------- Time zones ----------

// Offsets, fields and zone names live in date-zones.ts; the other modules import them from here.
export { localToUtc, offsetAt };

const userFields = (ctx: NativeContext, ms: number) => fieldsOf(ms, offsetAt(ctx.user().timeZone, ms));
const gmtFields = (ms: number) => fieldsOf(ms, 0);

/** Day of the week a week starts on: Monday in da_DK, Sunday in en_US. */
export function weekStart(ctx: NativeContext): number {
  const locale = ctx.user().locale;
  if (locale === 'da_DK') return 1;
  if (locale === 'en_US') return 0;
  throw new NotImplementedError(`toStartOfWeek in the locale ${locale}`, ctx.loc);
}

// ---------- Printing ----------

/** String.valueOf: a Date as `2024-02-28`, a Datetime in the user's zone, a Time with its Z. */
export function valueOfTemporal(ctx: NativeContext, v: Value): string | undefined {
  const t = temporalOf(v);
  if (!t) return undefined;
  if (t.kind === 'Date') return isoDate(t.key);
  if (t.kind === 'Time') return `${isoTime(t.key)}Z`;
  return formatPattern(ctx, 'yyyy-MM-dd HH:mm:ss', t.key, ctx.user().timeZone);
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** As the org's Java prints a temporal value inside an error message (case numbers/106); undefined for any other value. */
export function javaText(v: Value): string | undefined {
  const t = temporalOf(v);
  if (!t) return undefined;
  if (t.kind === 'Time') return `${isoTime(t.key)}Z`;
  const two = (n: number) => String(n).padStart(2, '0');
  if (t.kind === 'Date') {
    const f = gmtFields(t.key * MS_PER_DAY);
    return `${DAY_NAMES[f.weekday]} ${MONTH_NAMES[f.month - 1]} ${two(f.day)} 00:00:00 GMT ${f.year}`;
  }
  const f = gmtFields(t.key);
  return (
    'java.util.GregorianCalendar[time=?,areFieldsSet=false,areAllFieldsSet=false,lenient=true,' +
    'zone=sun.util.calendar.ZoneInfo[id="GMT",offset=0,dstSavings=0,useDaylight=false,transitions=0,lastRule=null],' +
    `firstDayOfWeek=1,minimalDaysInFirstWeek=1,ERA=?,YEAR=${f.year},MONTH=${f.month - 1},WEEK_OF_YEAR=?,WEEK_OF_MONTH=?,` +
    `DAY_OF_MONTH=${f.day},DAY_OF_YEAR=?,DAY_OF_WEEK=?,DAY_OF_WEEK_IN_MONTH=?,AM_PM=?,HOUR=?,HOUR_OF_DAY=${f.hour},` +
    `MINUTE=${f.minute},SECOND=${f.second},MILLISECOND=?,ZONE_OFFSET=?,DST_OFFSET=?]`
  );
}

/** A value as the org's Java names it in a valueOf error: a temporal value by its Java text, any other by its string. */
const objectText = (ctx: NativeContext, v: Exclude<Value, null>): string => javaText(v) ?? ctx.toString(v);

/** How debug and `+` print: a Date with a midnight, a Datetime in GMT. */
function displayString(v: Value): string {
  const t = temporalOf(v)!;
  if (t.kind === 'Date') return `${isoDate(t.key)} 00:00:00`;
  if (t.kind === 'Time') return `${isoTime(t.key)}Z`;
  return gmtDatetime(t.key);
}

// ---------- Parsing ----------

const calendarDate = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) && y >= 1 && y <= 9999;

/** `Date.valueOf`: `yyyy-M-d`, with a time of day after it that is left out; other text is a TypeException (case dates/011). */
function parseDate(_ctx: NativeContext, text: string): number {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?: \d{1,2}:\d{2}:\d{2}(?!\d).*)?$/.exec(text);
  if (!m || !calendarDate(Number(m[1]), Number(m[2]), Number(m[3]))) throw new ApexException('System.TypeException', `Invalid date: ${text}`);
  return dayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
}

/** Local wall clock milliseconds of `yyyy-MM-dd HH:mm:ss`. */
function parseDatetime(_ctx: NativeContext, text: string, _what: string): number {
  // Spaces before and any text after the seconds are left out (case dates/072); another digit there is unrecorded.
  const m = /^ *(\d{4})-(\d{1,2})-(\d{1,2}) (\d{1,2}):(\d{2}):(\d{2})(?!\d)/.exec(text);
  // Hours past 24 roll into the next day; text that is no date and time is a TypeException (case dates/011).
  if (!m || !calendarDate(Number(m[1]), Number(m[2]), Number(m[3]))) throw new ApexException('System.TypeException', `Invalid date/time: ${text}`);
  return dayNumber(Number(m[1]), Number(m[2]), Number(m[3])) * MS_PER_DAY + ((Number(m[4]) * 60 + Number(m[5])) * 60 + Number(m[6])) * 1000;
}

const validTimeOfDay = (h: number, mi: number, s: number) => h < 24 && mi < 60 && s < 60;

/**
 * A Datetime from the text JSON writes: `2024-03-31T10:00:00.000Z`, without
 * millis, or with a `+0200` offset (case dates/002).
 */
export function parseIsoDatetime(text: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:?\d{2})$/.exec(text);
  if (!m) return undefined;
  if (Number(m[1]) < 1 || !validTimeOfDay(Number(m[4]), Number(m[5]), Number(m[6]))) return undefined;
  const days = dayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
  if (isoDate(days) !== `${m[1]}-${m[2]}-${m[3]}`) return undefined;
  const base = days * MS_PER_DAY + ((Number(m[4]) * 60 + Number(m[5])) * 60 + Number(m[6])) * 1000 + Number((m[7] ?? '0').padEnd(3, '0'));
  if (m[8] === 'Z') return base;
  const sign = m[8]![0] === '-' ? -1 : 1;
  const digits = m[8]!.slice(1).replace(':', '');
  const oh = Number(digits.slice(0, 2));
  const om = Number(digits.slice(2));
  if (oh > 23 || om > 59) return undefined;
  return base - sign * (oh * 60 + om) * 60_000;
}

/** A Date from `2024-05-06`, or undefined. */
export function parseIsoDate(text: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return undefined;
  const days = dayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
  return isoDate(days) === text ? days : undefined;
}

/** A Time from `08:05:03.007Z`, `08:05:03`, or undefined. */
export function parseIsoTime(text: string): number | undefined {
  const m = /^(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z?$/.exec(text);
  if (!m || !validTimeOfDay(Number(m[1]), Number(m[2]), Number(m[3]))) return undefined;
  return ((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] ?? '0').padEnd(3, '0'));
}

// ---------- Classes ----------

const dateMethods = (kind: TemporalKind) => ({
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (_: NativeContext, s: Value, [o]: Value[]) => {
      const t = temporalOf(o ?? null);
      const mine = temporalOf(s);
      return boolean(sameSecond(s, o ?? null) ?? (!!t && !!mine && temporalEquals(mine, t)));
    },
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (_: NativeContext, s: Value) => {
      const k = self(s, kind);
      return integer(Number(BigInt.asIntN(32, BigInt(k) ^ (BigInt(k) >> 32n))));
    },
  },
  toString: { params: [], returns: 'String', impl: (_: NativeContext, s: Value) => string(displayString(s)) },
});

const msOf = (h: number, mi: number, s: number, ms = 0) => ((h * 60 + mi) * 60 + s) * 1000 + ms;

export const datesPlugin = definePlugin({
  name: 'stdlib/dates',
  register(r) {
    const dateOf = (v: Value) => self(v, 'Date');
    const dt = (v: Value) => self(v, 'Datetime');

    r.defineClass('Date', {
      namespace: 'System',
      // Immutable: a job gets the same value (case tests/Tst_B3_JobCopies).
      copy: immutableCopy,
      statics: {
        newInstance: { params: ['Integer', 'Integer', 'Integer'], returns: 'Date', impl: (ctx: NativeContext, [y, m, d]: Value[]) => dateValue(builtDay(ctx, int(y), int(m), int(d))) },
        parse: { params: ['String'], returns: 'Date', impl: (ctx: NativeContext, [t]: Value[]) => dateValue(parseUsDate(ctx, str(t))) },
        valueOf: [
          { params: ['String'], returns: 'Date', impl: (ctx: NativeContext, [t]: Value[]) => dateValue(parseDate(ctx, str(t))) },
          // An Object: a Date is itself, a Datetime its GMT day; any other value is refused with its Java text (case dates/010).
          { params: ['Object'], returns: 'Date', impl: (ctx: NativeContext, [v]: Value[]) => {
              const t = v === null || v === undefined ? undefined : temporalOf(v);
              if (v === null || v === undefined || t?.kind === 'Date') return v ?? null;
              if (t?.kind === 'Datetime') return dateValue(Math.floor(t.key / MS_PER_DAY));
              throw new ApexException('System.TypeException', `Invalid date: ${objectText(ctx, v)}`);
            } },
        ],
        today: { params: [], returns: 'Date', impl: (ctx: NativeContext) => dateValue(Math.floor((nowMs() + offsetAt(ctx.user().timeZone, nowMs())) / MS_PER_DAY)) },
        isLeapYear: { params: ['Integer'], returns: 'Boolean', impl: (_: NativeContext, [y]: Value[]) => boolean(isLeap(int(y))) },
        daysInMonth: { params: ['Integer', 'Integer'], returns: 'Integer', impl: (ctx: NativeContext, [y, m]: Value[]) => {
            if (int(m) < 1 || int(m) > 12) throw new NotImplementedError(`Date.daysInMonth of month ${int(m)}`, ctx.loc);
            return integer(daysInMonth(int(y), int(m)));
          } },
      },
      instance: {
        ...dateMethods('Date'),
        toString: { params: [], returns: 'String', impl: (_: NativeContext, s: Value) => string(displayString(s)) },
        addDays: { params: ['Integer'], returns: 'Date', impl: (_, s, [n]) => dateValue(dateOf(s) + int(n)) },
        addMonths: { params: ['Integer'], returns: 'Date', impl: (_, s, [n]) => dateValue(addMonths(dateOf(s), int(n))) },
        addYears: { params: ['Integer'], returns: 'Date', impl: (_, s, [n]) => dateValue(addMonths(dateOf(s), int(n) * 12)) },
        year: { params: [], returns: 'Integer', impl: (_, s) => integer(civil(dateOf(s)).year) },
        month: { params: [], returns: 'Integer', impl: (_, s) => integer(civil(dateOf(s)).month) },
        day: { params: [], returns: 'Integer', impl: (_, s) => integer(civil(dateOf(s)).day) },
        dayOfYear: { params: [], returns: 'Integer', impl: (_, s) => integer(dateOf(s) - dayNumber(civil(dateOf(s)).year, 1, 1) + 1) },
        daysBetween: { params: ['Date'], returns: 'Integer', impl: (_, s, [o]) => integer(arg(o, 'Date') - dateOf(s)) },
        // Whole calendar months by year and month; the days are ignored (case dates/001).
        monthsBetween: { params: ['Date'], returns: 'Integer', impl: (_, s, [o]) => {
            const a = civil(dateOf(s));
            const b = civil(arg(o, 'Date'));
            return integer((b.year - a.year) * 12 + b.month - a.month);
          } },
        toStartOfMonth: { params: [], returns: 'Date', impl: (_, s) => dateValue(dateOf(s) - civil(dateOf(s)).day + 1) },
        toStartOfWeek: { params: [], returns: 'Date', impl: (ctx, s) => {
            const days = dateOf(s);
            const weekday = (((days + 4) % 7) + 7) % 7;
            return dateValue(days - ((weekday - weekStart(ctx) + 7) % 7));
          } },
        isSameDay: { params: ['Date'], returns: 'Boolean', impl: (_, s, [o]) => boolean(arg(o, 'Date') === dateOf(s)) },
        format: { params: [], returns: 'String', impl: (ctx, s) => string(formatPattern(ctx, localePattern(ctx, 'date'), dateOf(s) * MS_PER_DAY, 'GMT')) },
      },
    });

    const local = (ctx: NativeContext, localMs: number) => datetimeValue(localToUtc(ctx.user().timeZone, localMs));
    const ymd = (ctx: NativeContext, y: Value | undefined, m: Value | undefined, d: Value | undefined) => builtDay(ctx, int(y), int(m), int(d)) * MS_PER_DAY;
    // Hours, minutes and seconds out of range carry too (case dates/071).
    const hms = (h: Value | undefined, mi: Value | undefined, s: Value | undefined) => msOf(int(h), int(mi), int(s));
    const both = (name: string, pick: (f: Fields, ms: number) => number) => ({
      [name]: { params: [], returns: 'Integer', impl: (ctx: NativeContext, s: Value) => integer(pick(userFields(ctx, dt(s)), dt(s))) },
      [`${name}Gmt`]: { params: [], returns: 'Integer', impl: (_: NativeContext, s: Value) => integer(pick(gmtFields(dt(s)), dt(s))) },
    });
    const doy = (f: Fields) => f.days - dayNumber(f.year, 1, 1) + 1;

    r.defineClass('Datetime', {
      namespace: 'System',
      // Immutable: a job gets the same value (case tests/Tst_B3_JobCopies).
      copy: immutableCopy,
      statics: {
        newInstance: [
          { params: ['Integer', 'Integer', 'Integer'], returns: 'Datetime', impl: (ctx: NativeContext, [y, m, d]: Value[]) => local(ctx, ymd(ctx, y, m, d)) },
          { params: ['Integer', 'Integer', 'Integer', 'Integer', 'Integer', 'Integer'], returns: 'Datetime', impl: (ctx: NativeContext, [y, m, d, h, mi, s]: Value[]) => local(ctx, ymd(ctx, y, m, d) + hms(h, mi, s)) },
          { params: ['Date', 'Time'], returns: 'Datetime', impl: (ctx: NativeContext, [d, t]: Value[]) => local(ctx, arg(d, 'Date') * MS_PER_DAY + arg(t, 'Time')) },
          { params: ['Long'], returns: 'Datetime', impl: (_: NativeContext, [ms]: Value[]) => datetimeValue(int(ms)) },
        ],
        newInstanceGmt: [
          { params: ['Integer', 'Integer', 'Integer'], returns: 'Datetime', impl: (ctx: NativeContext, [y, m, d]: Value[]) => datetimeValue(ymd(ctx, y, m, d)) },
          { params: ['Integer', 'Integer', 'Integer', 'Integer', 'Integer', 'Integer'], returns: 'Datetime', impl: (ctx: NativeContext, [y, m, d, h, mi, s]: Value[]) => datetimeValue(ymd(ctx, y, m, d) + hms(h, mi, s)) },
          { params: ['Date', 'Time'], returns: 'Datetime', impl: (_: NativeContext, [d, t]: Value[]) => datetimeValue(arg(d, 'Date') * MS_PER_DAY + arg(t, 'Time')) },
        ],
        // A Long is milliseconds since the epoch, as Datetime.newInstance(Long) (case dates/006).
        valueOf: [
          { params: ['String'], returns: 'Datetime', impl: (ctx: NativeContext, [t]: Value[]) => local(ctx, parseDatetime(ctx, str(t), 'Datetime.valueOf')) },
          { params: ['Long'], returns: 'Datetime', impl: (_: NativeContext, [ms]: Value[]) => (ms === null || ms === undefined ? null : datetimeValue(Number(ms.t === 'Long' || ms.t === 'Integer' ? ms.v : 0))) },
          // An Object: a Datetime is itself, an Integer or Long its milliseconds; any other value is refused with its Java text (cases dates/006, 010).
          { params: ['Object'], returns: 'Datetime', impl: (ctx: NativeContext, [v]: Value[]) => {
              if (v === null || v === undefined || temporalOf(v)?.kind === 'Datetime') return v ?? null;
              if (v.t === 'Long' || v.t === 'Integer') return datetimeValue(Number(v.v));
              throw new ApexException('System.TypeException', `Invalid date/time: ${objectText(ctx, v)}`);
            } },
        ],
        parse: { params: ['String'], returns: 'Datetime', impl: (ctx: NativeContext, [t]: Value[]) => local(ctx, parseUsDatetime(ctx, str(t))) },
        valueOfGmt: { params: ['String'], returns: 'Datetime', impl: (ctx: NativeContext, [t]: Value[]) => datetimeValue(parseDatetime(ctx, str(t), 'Datetime.valueOfGmt')) },
        now: { params: [], returns: 'Datetime', impl: (ctx: NativeContext) => datetimeValue(readClock(ctx)) },
      },
      instance: {
        ...dateMethods('Datetime'),
        getTime: { params: [], returns: 'Long', impl: (_, s) => long(BigInt(dt(s))) },
        ...both('hour', (f) => f.hour),
        ...both('minute', (f) => f.minute),
        ...both('second', (f) => f.second),
        ...both('millisecond', (f) => f.ms),
        ...both('day', (f) => f.day),
        ...both('month', (f) => f.month),
        ...both('year', (f) => f.year),
        ...both('dayOfYear', doy),
        date: { params: [], returns: 'Date', impl: (ctx, s) => dateValue(userFields(ctx, dt(s)).days) },
        dateGmt: { params: [], returns: 'Date', impl: (_, s) => dateValue(gmtFields(dt(s)).days) },
        time: { params: [], returns: 'Time', impl: (ctx, s) => {
            const f = userFields(ctx, dt(s));
            return timeValue(msOf(f.hour, f.minute, f.second, f.ms));
          } },
        timeGmt: { params: [], returns: 'Time', impl: (_, s) => {
            const f = gmtFields(dt(s));
            return timeValue(msOf(f.hour, f.minute, f.second, f.ms));
          } },
        addDays: { params: ['Integer'], returns: 'Datetime', impl: (_, s, [n]) => datetimeValue(dt(s) + int(n) * MS_PER_DAY) },
        addHours: { params: ['Integer'], returns: 'Datetime', impl: (_, s, [n]) => datetimeValue(dt(s) + int(n) * 3_600_000) },
        addMinutes: { params: ['Integer'], returns: 'Datetime', impl: (_, s, [n]) => datetimeValue(dt(s) + int(n) * 60_000) },
        addSeconds: { params: ['Integer'], returns: 'Datetime', impl: (_, s, [n]) => datetimeValue(dt(s) + int(n) * 1000) },
        addMonths: { params: ['Integer'], returns: 'Datetime', impl: (_, s, [n]) => {
            const days = Math.floor(dt(s) / MS_PER_DAY);
            return datetimeValue(addMonths(days, int(n)) * MS_PER_DAY + (dt(s) - days * MS_PER_DAY));
          } },
        addYears: { params: ['Integer'], returns: 'Datetime', impl: (_, s, [n]) => {
            const days = Math.floor(dt(s) / MS_PER_DAY);
            return datetimeValue(addMonths(days, int(n) * 12) * MS_PER_DAY + (dt(s) - days * MS_PER_DAY));
          } },
        isSameDay: { params: ['Datetime'], returns: 'Boolean', impl: (ctx, s, [o]) => boolean(userFields(ctx, arg(o, 'Datetime')).days === userFields(ctx, dt(s)).days) },
        format: [
          { params: [], returns: 'String', impl: (ctx, s) => string(formatPattern(ctx, localePattern(ctx, 'datetime'), dt(s), ctx.user().timeZone)) },
          { params: ['String'], returns: 'String', impl: (ctx, s, [p]) => string(formatPattern(ctx, str(p), dt(s), ctx.user().timeZone)) },
          { params: ['String', 'String'], returns: 'String', impl: (ctx, s, [p, tz]) => string(formatPattern(ctx, str(p), dt(s), str(tz))) },
        ],
        formatGmt: { params: ['String'], returns: 'String', impl: (ctx, s, [p]) => string(formatPattern(ctx, str(p), dt(s), 'GMT')) },
        formatLong: { params: [], returns: 'String', impl: (ctx, s) => string(formatPattern(ctx, localePattern(ctx, 'long'), dt(s), ctx.user().timeZone)) },
      },
    });

    const tm = (v: Value) => self(v, 'Time');
    const addTime = (unit: number) => (_: NativeContext, s: Value, [n]: Value[]) => timeValue(tm(s) + int(n) * unit);
    r.defineClass('Time', {
      namespace: 'System',
      // Immutable: a job gets the same value (case tests/Tst_B3_JobCopies).
      copy: immutableCopy,
      statics: {
        newInstance: { params: ['Integer', 'Integer', 'Integer', 'Integer'], returns: 'Time', impl: (ctx: NativeContext, [h, mi, s, ms]: Value[]) => {
            // Parts past their unit carry, and past midnight starts over (case dates/071); a negative one is unrecorded.
            if (int(h) < 0 || int(mi) < 0 || int(s) < 0 || int(ms) < 0) throw new NotImplementedError('a Time of a negative part', ctx.loc);
            return timeValue(msOf(int(h), int(mi), int(s), int(ms)) % MS_PER_DAY);
          } },
      },
      instance: {
        ...dateMethods('Time'),
        hour: { params: [], returns: 'Integer', impl: (_, s) => integer(Math.floor(tm(s) / 3_600_000)) },
        minute: { params: [], returns: 'Integer', impl: (_, s) => integer(Math.floor(tm(s) / 60_000) % 60) },
        second: { params: [], returns: 'Integer', impl: (_, s) => integer(Math.floor(tm(s) / 1000) % 60) },
        millisecond: { params: [], returns: 'Integer', impl: (_, s) => integer(tm(s) % 1000) },
        addHours: { params: ['Integer'], returns: 'Time', impl: addTime(3_600_000) },
        addMinutes: { params: ['Integer'], returns: 'Time', impl: addTime(60_000) },
        addSeconds: { params: ['Integer'], returns: 'Time', impl: addTime(1000) },
        addMilliseconds: { params: ['Integer'], returns: 'Time', impl: addTime(1) },
      },
    });

    // System.now(), System.today() and System.currentTimeMillis(), in the same plugin as the classes they return.
    r.defineClass('System', {
      statics: {
        now: { params: [], returns: 'Datetime', impl: (ctx: NativeContext) => datetimeValue(readClock(ctx)) },
        currentTimeMillis: { params: [], returns: 'Long', impl: (ctx: NativeContext) => long(BigInt(readClock(ctx))) },
        today: { params: [], returns: 'Date', impl: (ctx: NativeContext) => dateValue(Math.floor((nowMs() + offsetAt(ctx.user().timeZone, nowMs())) / MS_PER_DAY)) },
      },
    });
  },
});
