// Time counted in business hours only: what is open, the next opening, adding an interval and the time between two instants (cases dates/121-125, 128, 129).

import { MS_PER_DAY, NotImplementedError } from '@napex/apex-model';
import { localToUtc, offsetAt } from '@napex/apex-values';
import { recursOn, weekday, type Recurrence } from './recurrence.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const HORIZON_DAYS = 366 * 400;

type Span = readonly [from: number, to: number];
type Repeated = 'earlier' | 'later';

export interface Holiday {
  on: number | Recurrence;
  closed: Span;
}

export interface Hours {
  zone: string;
  week: readonly (Span | null)[];
  holidays: readonly Holiday[];
}

export const WHOLE_DAY: Span = [0, MS_PER_DAY];

const isWholeDay = (span: Span | null): boolean => span?.[0] === 0 && span[1] === MS_PER_DAY;

const alwaysOpen = (h: Hours): boolean => !h.holidays.length && h.week.every(isWholeDay);

const fallsOn = ({ on }: Holiday, day: number): boolean => (typeof on === 'number' ? on === day : recursOn(on, day));

const without = (open: readonly Span[], [from, to]: Span): Span[] =>
  open.flatMap(([a, b]): Span[] => [[a, Math.min(b, from)], [Math.max(a, to), b]]).filter(([a, b]) => a < b);

function openOn(h: Hours, day: number): readonly Span[] {
  const hours = h.week[weekday(day)];
  if (!hours) return [];
  return h.holidays.filter((holiday) => fallsOn(holiday, day)).reduce<readonly Span[]>((open, { closed }) => without(open, closed), [hours]);
}

function instantOf(zone: string, wall: number, repeated: Repeated): number {
  const change = Math.abs(offsetAt(zone, wall + MS_PER_DAY) - offsetAt(zone, wall - MS_PER_DAY));
  if (change !== 0 && change !== HOUR) throw new NotImplementedError(`business hours over a time change of ${change / MINUTE} minutes, in ${zone}`);
  return localToUtc(zone, wall, repeated);
}

const wallOf = (zone: string, ms: number): number => ms + offsetAt(zone, ms);

const settled = (zone: string, ms: number, repeated: Repeated): number => instantOf(zone, wallOf(zone, ms), repeated);

const wholeMinute = (ms: number): number => Math.floor(ms / MINUTE) * MINUTE;

function* openSpans(h: Hours, from: number, step: 1 | -1, repeated: Repeated): Generator<Span, never> {
  const first = Math.floor(wallOf(h.zone, from) / MS_PER_DAY);
  for (let n = 0; n < HORIZON_DAYS; n++) {
    const day = first + n * step;
    const spans = openOn(h, day).map(([a, b]): Span => [instantOf(h.zone, day * MS_PER_DAY + a, repeated), instantOf(h.zone, day * MS_PER_DAY + b, repeated)]).filter(([a, b]) => a < b);
    yield* step === 1 ? spans : spans.reverse();
  }
  throw new NotImplementedError('business hours counted over more than 400 years');
}

function fromSpans<T>(spans: Generator<Span, never>, answer: (span: Span) => T | undefined): T {
  for (;;) {
    const found = answer(spans.next().value);
    if (found !== undefined) return found;
  }
}

export function nextOpening(h: Hours, ms: number): number {
  const minute = wholeMinute(ms);
  if (alwaysOpen(h)) return minute;
  const from = settled(h.zone, minute, 'later');
  return fromSpans(openSpans(h, from, 1, 'later'), ([a, b]) => (b > from ? Math.max(a, from) : undefined));
}

export const isOpen = (h: Hours, ms: number): boolean => nextOpening(h, ms) === wholeMinute(ms);

export function addOpenTime(h: Hours, ms: number, interval: number): number {
  if (interval === 0) return ms;
  if (alwaysOpen(h)) return ms + interval;
  const from = settled(h.zone, wholeMinute(ms), 'later') + (ms - Math.floor(ms / 1000) * 1000);
  const step = interval > 0 ? 1 : -1;
  let left = Math.abs(interval);
  return fromSpans(openSpans(h, from, step, 'later'), ([a, b]) => {
    const [start, end] = step === 1 ? [Math.max(a, from), b] : [a, Math.min(b, from)];
    if (start >= end) return undefined;
    if (end - start >= left) return step === 1 ? start + left : end - left;
    left -= end - start;
    return undefined;
  });
}

export function openTimeBetween(h: Hours, start: number, end: number): number {
  if (alwaysOpen(h)) return end - start;
  const [from, to] = [settled(h.zone, start, 'earlier'), settled(h.zone, end, 'earlier')];
  const [low, high] = from <= to ? [from, to] : [to, from];
  let open = 0;
  for (const [a, b] of openSpans(h, low, 1, 'earlier')) {
    if (a >= high) break;
    open += Math.max(0, Math.min(b, high) - Math.max(a, low));
  }
  return from > to && open ? -open : open;
}
