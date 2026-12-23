// Date, Datetime and Time values (cases dates/*): objects of the native classes
// of those names, each holding one number. Operators reach them through
// temporalOf, without calling methods.

import { ref, type Value } from './values.ts';

export type TemporalKind = 'Date' | 'Datetime' | 'Time';

const TEMPORAL = Symbol('Temporal');

/** The native slot of a Date, Datetime or Time. */
export interface TemporalState {
  readonly [TEMPORAL]: true;
  readonly kind: TemporalKind;
  /** Date: days since 1970-01-01. Datetime: milliseconds since the epoch, UTC. Time: milliseconds since midnight. */
  readonly key: number;
}

function temporal(kind: TemporalKind, key: number): Value {
  const native: TemporalState = { [TEMPORAL]: true, kind, key };
  return ref({ type: { name: kind, args: [] }, fields: new Map(), native });
}

export const MS_PER_DAY = 86_400_000;

/** A Date: days since 1970-01-01. */
export const dateValue = (days: number): Value => temporal('Date', days);
/** A Datetime: milliseconds since the epoch. */
export const datetimeValue = (ms: number): Value => temporal('Datetime', ms);
/** A Time: milliseconds since midnight, wrapped into one day. */
export const timeValue = (ms: number): Value => temporal('Time', ((ms % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY);

/** The state of a Date, Datetime or Time value, or undefined for any other value. */
export function temporalOf(v: Value): TemporalState | undefined {
  if (v?.t !== 'Ref') return undefined;
  const n = v.v.native as Partial<TemporalState> | undefined;
  return n?.[TEMPORAL] ? (n as TemporalState) : undefined;
}

/** A Date as the Datetime at its midnight GMT (cases dates/008, 009); a value that is no Date is undefined. */
export function datetimeOfDate(v: Value): Value | undefined {
  const t = temporalOf(v);
  return t?.kind === 'Date' ? datetimeValue(t.key * MS_PER_DAY) : undefined;
}

/** Whether two temporal values are equal: the same kind and number, or a Date and the Datetime at its midnight GMT (case dates/009). */
export function temporalEquals(a: TemporalState, b: TemporalState): boolean {
  if (a.kind === b.kind) return a.key === b.key;
  if (a.kind === 'Date' && b.kind === 'Datetime') return a.key * MS_PER_DAY === b.key;
  if (a.kind === 'Datetime' && b.kind === 'Date') return a.key === b.key * MS_PER_DAY;
  return false;
}

/**
 * Whether two values are Datetimes of the same second, as `equals`, assertEquals and `==` through an Object see them; `==` of two Datetimes
 * and a Set tell their milliseconds apart (case dates/116). Undefined when either is no Datetime.
 */
export function sameSecond(a: Value, b: Value): boolean | undefined {
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  if (ta?.kind !== 'Datetime' || tb?.kind !== 'Datetime') return undefined;
  return Math.floor(ta.key / 1000) === Math.floor(tb.key / 1000);
}

/** Year, month (1-12) and day of a day number, in the proleptic Gregorian calendar. */
export function civil(days: number): { year: number; month: number; day: number } {
  const d = new Date(days * MS_PER_DAY);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** The day number of a year, month (1-12) and day; out-of-range months and days roll over. */
export function dayNumber(year: number, month: number, day: number): number {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  return Math.floor(d.getTime() / MS_PER_DAY);
}

/** A number as digits, padded with zeros to a width (two by default): `07`, `0007`. */
export const zeroPad = (n: number, w = 2): string => String(n).padStart(w, '0');

/** `2024-02-28`. */
export function isoDate(days: number): string {
  const { year, month, day } = civil(days);
  return `${zeroPad(year, 4)}-${zeroPad(month)}-${zeroPad(day)}`;
}

/** `08:05:03.007`. */
export function isoTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${zeroPad(Math.floor(s / 3600))}:${zeroPad(Math.floor(s / 60) % 60)}:${zeroPad(s % 60)}.${zeroPad(ms % 1000, 3)}`;
}

/** `2024-03-31 00:30:15`: a Datetime in GMT, as debug prints it (case dates/002). */
export function gmtDatetime(ms: number): string {
  const days = Math.floor(ms / MS_PER_DAY);
  return `${isoDate(days)} ${isoTime(ms - days * MS_PER_DAY).slice(0, 8)}`;
}
