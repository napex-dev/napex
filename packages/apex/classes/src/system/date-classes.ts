// The Date, Datetime and Time classes, which write and read in the running user's time zone and locale (cases dates/*).
import {
  ApexException,
  MS_PER_DAY,
  NotImplementedError,
  boolean,
  civil,
  dateValue,
  datetimeValue,
  dayNumber,
  defineNativeClasses,
  integer,
  isoDate,
  nullArgument,
  long,
  readClock,
  string,
  sameSecond,
  temporalEquals,
  temporalOf,
  timeValue,
  type NativeContext,
  type TemporalKind,
  type Value,
} from '@napex/apex-model';
import {
  addMonths,
  builtDay,
  daysInMonth,
  displayString,
  fieldsOf,
  formatPattern,
  immutableCopy,
  isLeapYear,
  javaText,
  localePattern,
  localToUtc,
  offsetAt,
  parseDate,
  parseDatetime,
  parseLocaleDate,
  parseLocaleDatetime,
  type Fields,
} from '@napex/apex-values';
import { runningLanguage, runningLocale, runningTimeZone, todayOf, weekStart } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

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

const userFields = (ctx: NativeContext, ms: number) => fieldsOf(ms, offsetAt(runningTimeZone(orgRun(ctx), ctx.loc), ms));
const gmtFields = (ms: number) => fieldsOf(ms, 0);

const formatted = (ctx: NativeContext, pattern: string, ms: number, zone = runningTimeZone(orgRun(ctx), ctx.loc)) =>
  formatPattern(pattern, ms, zone, /E|MMM/.test(pattern) ? { locale: runningLocale(orgRun(ctx), ctx.loc), language: runningLanguage(orgRun(ctx), ctx.loc) } : undefined, ctx.loc);
const localised = (ctx: NativeContext, kind: 'date' | 'datetime' | 'long', ms: number, zone = runningTimeZone(orgRun(ctx), ctx.loc)) =>
  formatted(ctx, localePattern(kind, runningLocale(orgRun(ctx), ctx.loc), ctx.loc), ms, zone);

function temporalString(ctx: NativeContext, v: Value | undefined): Value {
  const t = temporalOf(v ?? null);
  if (!t) return null;
  return string(t.kind === 'Date' ? isoDate(t.key) : formatted(ctx, 'yyyy-MM-dd HH:mm:ss', t.key));
}

const objectText = (ctx: NativeContext, v: Exclude<Value, null>): string => javaText(v) ?? ctx.toString(v);

const CALENDAR_HASH_SALT = 577755;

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
      const k = BigInt(kind === 'Date' ? self(s, kind) * MS_PER_DAY : self(s, kind));
      const folded = Number(BigInt.asIntN(32, k ^ (k >> 32n)));
      return integer(kind === 'Datetime' ? folded ^ CALENDAR_HASH_SALT : folded);
    },
  },
  toString: { params: [], returns: 'String', impl: (_: NativeContext, s: Value) => string(displayString(s)) },
});

const msOf = (h: number, mi: number, s: number, ms = 0) => ((h * 60 + mi) * 60 + s) * 1000 + ms;

export const datesClasses = defineNativeClasses({
  name: 'apex-classes/dates',
  register(r) {
    const dateOf = (v: Value) => self(v, 'Date');
    const dt = (v: Value) => self(v, 'Datetime');

    r.defineClass('Date', {
      namespace: 'System',
      copy: immutableCopy,
      statics: {
        newInstance: { params: ['Integer', 'Integer', 'Integer'], returns: 'Date', impl: (ctx: NativeContext, [y, m, d]: Value[]) => dateValue(builtDay(int(y), int(m), int(d), ctx.loc)) },
        parse: { params: ['String'], returns: 'Date', impl: (ctx: NativeContext, [t]: Value[]) => dateValue(parseLocaleDate(str(t), runningLocale(orgRun(ctx), ctx.loc), ctx.loc)) },
        valueOf: [
          { params: ['String'], returns: 'Date', impl: (ctx: NativeContext, [t]: Value[]) => dateValue(parseDate(str(t))) },
          { params: ['Object'], returns: 'Date', impl: (ctx: NativeContext, [v]: Value[]) => {
              const t = v === null || v === undefined ? undefined : temporalOf(v);
              if (v === null || v === undefined || t?.kind === 'Date') return v ?? null;
              if (t?.kind === 'Datetime') return dateValue(Math.floor(t.key / MS_PER_DAY));
              throw new ApexException('System.TypeException', `Invalid date: ${objectText(ctx, v)}`);
            } },
        ],
        today: { params: [], returns: 'Date', impl: (ctx: NativeContext) => dateValue(todayOf(orgRun(ctx), ctx.loc)) },
        isLeapYear: { params: ['Integer'], returns: 'Boolean', impl: (_: NativeContext, [y]: Value[]) => boolean(isLeapYear(int(y))) },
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
        daysBetween: { params: ['Date'], returns: 'Integer', impl: (_, s, [o]) => integer(Math.trunc(arg(o, 'Date') - dateOf(s))) },
        monthsBetween: { params: ['Date'], returns: 'Integer', impl: (_, s, [o]) => {
            const a = civil(dateOf(s));
            const b = civil(arg(o, 'Date'));
            return integer((b.year - a.year) * 12 + b.month - a.month);
          } },
        toStartOfMonth: { params: [], returns: 'Date', impl: (_, s) => dateValue(dateOf(s) - civil(dateOf(s)).day + 1) },
        toStartOfWeek: { params: [], returns: 'Date', impl: (ctx, s) => {
            const days = dateOf(s);
            const weekday = (((days + 4) % 7) + 7) % 7;
            return dateValue(days - ((weekday - weekStart(orgRun(ctx), ctx.loc) + 7) % 7));
          } },
        isSameDay: { params: ['Date'], returns: 'Boolean', impl: (_, s, [o]) => boolean(arg(o, 'Date') === dateOf(s)) },
        format: { params: [], returns: 'String', impl: (ctx, s) => string(localised(ctx, 'date', dateOf(s) * MS_PER_DAY, 'GMT')) },
      },
    });

    const local = (ctx: NativeContext, localMs: number) => datetimeValue(localToUtc(runningTimeZone(orgRun(ctx), ctx.loc), localMs));
    const ymd = (ctx: NativeContext, y: Value | undefined, m: Value | undefined, d: Value | undefined) => builtDay(int(y), int(m), int(d), ctx.loc) * MS_PER_DAY;
    const hms = (h: Value | undefined, mi: Value | undefined, s: Value | undefined) => msOf(int(h), int(mi), int(s));
    const both = (name: string, pick: (f: Fields, ms: number) => number) => ({
      [name]: { params: [], returns: 'Integer', impl: (ctx: NativeContext, s: Value) => integer(pick(userFields(ctx, dt(s)), dt(s))) },
      [`${name}Gmt`]: { params: [], returns: 'Integer', impl: (_: NativeContext, s: Value) => integer(pick(gmtFields(dt(s)), dt(s))) },
    });
    const doy = (f: Fields) => f.days - dayNumber(f.year, 1, 1) + 1;

    r.defineClass('Datetime', {
      namespace: 'System',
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
        valueOf: [
          { params: ['String'], returns: 'Datetime', impl: (ctx: NativeContext, [t]: Value[]) => local(ctx, parseDatetime(str(t))) },
          { params: ['Long'], returns: 'Datetime', impl: (_: NativeContext, [ms]: Value[]) => (ms === null || ms === undefined ? null : datetimeValue(Number(ms.t === 'Long' || ms.t === 'Integer' ? ms.v : 0))) },
          { params: ['Object'], returns: 'Datetime', impl: (ctx: NativeContext, [v]: Value[]) => {
              if (v === null || v === undefined || temporalOf(v)?.kind === 'Datetime') return v ?? null;
              if (v.t === 'Long' || v.t === 'Integer') return datetimeValue(Number(v.v));
              throw new ApexException('System.TypeException', `Invalid date/time: ${objectText(ctx, v)}`);
            } },
        ],
        parse: { params: ['String'], returns: 'Datetime', impl: (ctx: NativeContext, [t]: Value[]) => local(ctx, parseLocaleDatetime(str(t), runningLocale(orgRun(ctx), ctx.loc), ctx.loc)) },
        valueOfGmt: { params: ['String'], returns: 'Datetime', impl: (ctx: NativeContext, [t]: Value[]) => datetimeValue(parseDatetime(str(t))) },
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
          { params: [], returns: 'String', impl: (ctx, s) => string(localised(ctx, 'datetime', dt(s))) },
          { params: ['String'], returns: 'String', impl: (ctx, s, [p]) => string(formatted(ctx, str(p), dt(s))) },
          { params: ['String', 'String'], returns: 'String', impl: (ctx, s, [p, tz]) => string(formatted(ctx, str(p), dt(s), str(tz))) },
        ],
        formatGmt: { params: ['String'], returns: 'String', impl: (ctx, s, [p]) => string(formatted(ctx, str(p), dt(s), 'GMT')) },
        formatLong: { params: [], returns: 'String', impl: (ctx, s) => string(localised(ctx, 'long', dt(s))) },
      },
    });

    const tm = (v: Value) => self(v, 'Time');
    const addTime = (unit: number) => (_: NativeContext, s: Value, [n]: Value[]) => timeValue(tm(s) + int(n) * unit);
    r.defineClass('Time', {
      namespace: 'System',
      copy: immutableCopy,
      statics: {
        newInstance: { params: ['Integer', 'Integer', 'Integer', 'Integer'], returns: 'Time', impl: (ctx: NativeContext, [h, mi, s, ms]: Value[]) => {
            const since = msOf(int(h), int(mi), int(s), int(ms)) % MS_PER_DAY;
            return timeValue(since < 0 ? since + MS_PER_DAY : since);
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

    r.defineClass('String', {
      namespace: 'System',
      statics: {
        valueOf: [
          { params: ['Date'], returns: 'String', impl: (ctx: NativeContext, [v]: Value[]) => temporalString(ctx, v) },
          { params: ['Datetime'], returns: 'String', impl: (ctx: NativeContext, [v]: Value[]) => temporalString(ctx, v) },
        ],
      },
    });

    r.defineClass('System', {
      statics: {
        now: { params: [], returns: 'Datetime', impl: (ctx: NativeContext) => datetimeValue(readClock(ctx)) },
        currentTimeMillis: { params: [], returns: 'Long', impl: (ctx: NativeContext) => long(BigInt(readClock(ctx))) },
        today: { params: [], returns: 'Date', impl: (ctx: NativeContext) => dateValue(todayOf(orgRun(ctx), ctx.loc)) },
      },
    });
  },
});
