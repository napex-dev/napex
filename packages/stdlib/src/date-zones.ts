// Time zone arithmetic for dates.ts (cases dates/*): zone offsets, local wall clock to instant, broken-down fields, zone names.

import { MS_PER_DAY, NotImplementedError, civil, type NativeContext } from '@napex/plugin-api';

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(tz: string): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    } catch {
      throw new NotImplementedError(`the time zone ${tz}`);
    }
    formatters.set(tz, f);
  }
  return f;
}

const MINUTE = 60_000;
/** From 1973 on every zone changes its offset at a whole minute (Hebron at 00:01 in 2011), so one answer holds for the minute. */
const WHOLE_MINUTES = Date.UTC(1973, 0, 1);
const offsets = new Map<string, Map<number, number>>();

/** Milliseconds a zone is ahead of GMT at an instant. */
export function offsetAt(tz: string, ms: number): number {
  if (!(ms >= WHOLE_MINUTES)) return offsetOf(tz, ms);
  let known = offsets.get(tz);
  if (!known) offsets.set(tz, (known = new Map()));
  const minute = Math.floor(ms / MINUTE);
  let offset = known.get(minute);
  if (offset === undefined) {
    offset = offsetOf(tz, ms);
    if (known.size > 50_000) known.clear();
    known.set(minute, offset);
  }
  return offset;
}

function offsetOf(tz: string, ms: number): number {
  const sec = Math.floor(ms / 1000) * 1000;
  const p: Record<string, number> = {};
  for (const part of formatter(tz).formatToParts(sec)) if (part.type !== 'literal') p[part.type] = Number(part.value);
  // Date.UTC maps the years 0-99 to 1900-1999, so build the wall clock the way dayNumber does.
  const wall = new Date(0);
  wall.setUTCFullYear(p.year!, p.month! - 1, p.day!);
  wall.setUTCHours(p.hour! % 24, p.minute!, p.second!, 0);
  return wall.getTime() - sec;
}

/**
 * The instant of a local wall clock time. A time in the gap of a spring
 * forward and an ambiguous time in the fall back both use the offset from
 * before the transition (case dates/002: 2:30 on 2024-03-31 in Paris is 01:30Z).
 */
export function localToUtc(tz: string, localMs: number): number {
  const before = offsetAt(tz, localMs - MS_PER_DAY);
  const after = offsetAt(tz, localMs + MS_PER_DAY);
  const valid = [before, after].filter((o, i, a) => a.indexOf(o) === i && offsetAt(tz, localMs - o) === o);
  return localMs - (valid.length === 1 ? valid[0]! : before);
}

export interface Fields {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  ms: number;
  /** Day of week, 0 = Sunday. */
  weekday: number;
  /** Day number of the local date. */
  days: number;
}

export function fieldsOf(ms: number, offset: number): Fields {
  const local = ms + offset;
  const days = Math.floor(local / MS_PER_DAY);
  const rest = local - days * MS_PER_DAY;
  const { year, month, day } = civil(days);
  return {
    year,
    month,
    day,
    hour: Math.floor(rest / 3_600_000),
    minute: Math.floor(rest / 60_000) % 60,
    second: Math.floor(rest / 1000) % 60,
    ms: rest % 1000,
    weekday: (((days + 4) % 7) + 7) % 7,
    days,
  };
}

/** The zone's short name at an instant: CET, CEST, GMT, EST... */
export function zoneName(tz: string, ms: number, ctx: NativeContext): string {
  if (tz === 'GMT' || tz === 'UTC') return 'GMT';
  const locale = tz.startsWith('Europe/') ? 'en-GB' : 'en-US';
  const name = new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: 'short' }).formatToParts(ms).find((p) => p.type === 'timeZoneName')?.value ?? '';
  if (!name || /^(GMT|UTC)[+-]/.test(name)) throw new NotImplementedError(`the name of the time zone ${tz}`, ctx.loc);
  return name;
}
