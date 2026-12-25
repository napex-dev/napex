// Date, Datetime and Time values (cases dates/*): native-class objects each holding one number, which operators read through temporalOf.
import { ref, type Value } from './values.ts';

export type TemporalKind = 'Date' | 'Datetime' | 'Time';

const TEMPORAL = Symbol('Temporal');

export interface TemporalState {
  readonly [TEMPORAL]: true;
  readonly kind: TemporalKind;
  readonly key: number;
}

function temporal(kind: TemporalKind, key: number): Value {
  const native: TemporalState = { [TEMPORAL]: true, kind, key };
  return ref({ type: { name: kind, args: [] }, fields: new Map(), native });
}

export const MS_PER_DAY = 86_400_000;

export const dateValue = (days: number): Value => temporal('Date', days);
export const datetimeValue = (ms: number): Value => temporal('Datetime', ms);
export const timeValue = (ms: number): Value => temporal('Time', ((ms % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY);

export function temporalOf(v: Value): TemporalState | undefined {
  if (v?.t !== 'Ref') return undefined;
  const n = v.v.native as Partial<TemporalState> | undefined;
  return n?.[TEMPORAL] ? (n as TemporalState) : undefined;
}

export function datetimeOfDate(v: Value): Value | undefined {
  const t = temporalOf(v);
  return t?.kind === 'Date' ? datetimeValue(t.key * MS_PER_DAY) : undefined;
}

export function temporalEquals(a: TemporalState, b: TemporalState): boolean {
  if (a.kind === b.kind) return a.key === b.key;
  if (a.kind === 'Date' && b.kind === 'Datetime') return a.key * MS_PER_DAY === b.key;
  if (a.kind === 'Datetime' && b.kind === 'Date') return a.key === b.key * MS_PER_DAY;
  return false;
}

export function sameSecond(a: Value, b: Value): boolean | undefined {
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  if (ta?.kind !== 'Datetime' || tb?.kind !== 'Datetime') return undefined;
  return Math.floor(ta.key / 1000) === Math.floor(tb.key / 1000);
}

export function civil(days: number): { year: number; month: number; day: number } {
  const d = new Date(days * MS_PER_DAY);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function dayNumber(year: number, month: number, day: number): number {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  return Math.floor(d.getTime() / MS_PER_DAY);
}

export const zeroPad = (n: number, w = 2): string => String(n).padStart(w, '0');

export function isoDate(days: number): string {
  const { year, month, day } = civil(days);
  return `${zeroPad(year, 4)}-${zeroPad(month)}-${zeroPad(day)}`;
}

export function isoTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${zeroPad(Math.floor(s / 3600))}:${zeroPad(Math.floor(s / 60) % 60)}:${zeroPad(s % 60)}.${zeroPad(ms % 1000, 3)}`;
}

export function gmtDatetime(ms: number): string {
  const days = Math.floor(ms / MS_PER_DAY);
  return `${isoDate(days)} ${isoTime(ms - days * MS_PER_DAY).slice(0, 8)}`;
}
