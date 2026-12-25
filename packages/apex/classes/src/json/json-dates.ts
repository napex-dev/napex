// JSON.deserialize of a string into Date, Datetime or Time: the spellings the org accepts and where it says the text is malformed (cases json/040, json/112).

import { MS_PER_DAY, NotImplementedError, datetimeValue, dateValue, dayNumber, timeValue, type NativeContext, type Value } from '@napex/apex-model';
import { localToUtc, parseIsoDate, parseIsoTime, jsonError } from '@napex/apex-values';

const DATE = [/\d+/y, /-/y, /\d{1,2}/y, /-/y, /\d{1,2}/y];
const DATETIME = [...DATE, /T/y, /(\d{1,2}(:\d{1,2}(:\d{1,2}([.,]\d+)?)?)?)?/y, /(Z|[+-]\d{2}(:?\d{2})?)?/y];
const TIME = [/\d{2}/y, /:/y, /\d{2}/y, /:/y, /\d{2}/y, /(\.\d{1,3})?/y, /Z?/y];

function readTo(text: string, pieces: RegExp[]): number {
  let at = 0;
  for (const p of pieces) {
    p.lastIndex = at;
    const m = p.exec(text);
    if (!m) break;
    at += m[0].length;
  }
  return at;
}

function malformed(text: string, at: number): Error {
  return jsonError(at === 0 ? `Invalid format: "${text}"` : `Invalid format: "${text}" is malformed at "${text.slice(at)}"`);
}

function dayOf(text: string): number | undefined {
  const m = /^(\d+)-(\d{1,2})-(\d{1,2})$/.exec(text);
  return m ? parseIsoDate(`${m[1]!.padStart(4, '0')}-${m[2]!.padStart(2, '0')}-${m[3]!.padStart(2, '0')}`) : undefined;
}

function instantOf(ctx: NativeContext, text: string): number {
  const m = /^(\d+)-(\d{1,2})-(\d{1,2})T(?:(\d{1,2})(?::(\d{1,2})(?::(\d{1,2})(?:[.,](\d+))?)?)?)?(?:Z|([+-])(\d{2}):?(\d{2})?)?$/.exec(text)!;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map((v) => Number(v ?? 0)) as [number, number, number, number, number, number];
  const inRange = (value: number, field: string, low: number, high: number) => {
    if (value < low || value > high) throw jsonError(`Cannot parse "${text}": Value ${value} for ${field} must be in the range [${low},${high}]`);
  };
  const offsetHours = Number(m[9] ?? 0);
  const offsetMinutes = Number(m[10] ?? 0);
  if (year < 1 || year > 9999 || offsetHours > 23 || offsetMinutes > 59) throw new NotImplementedError(`JSON.deserialize of '${text}' into Datetime`, ctx.loc);
  inRange(month, 'monthOfYear', 1, 12);
  inRange(day, 'dayOfMonth', 1, dayNumber(year, month + 1, 1) - dayNumber(year, month, 1));
  inRange(hour, 'hourOfDay', 0, 23);
  inRange(minute, 'minuteOfHour', 0, 59);
  inRange(second, 'secondOfMinute', 0, 59);
  const millis = Number((m[7] ?? '').slice(0, 3).padEnd(3, '0'));
  const offset = (m[8] === '-' ? -1 : 1) * (offsetHours * 60 + offsetMinutes) * 60_000;
  return dayNumber(year, month, day) * MS_PER_DAY + ((hour * 60 + minute) * 60 + second) * 1000 + millis - offset;
}

export function deserializeTemporal(ctx: NativeContext, text: string, kind: 'date' | 'datetime' | 'time'): Value {
  const pieces = kind === 'date' ? DATE : kind === 'datetime' ? DATETIME : TIME;
  const end = readTo(text, pieces);
  if (kind === 'date') {
    const days = end === text.length ? dayOf(text) : undefined;
    if (days === undefined) throw malformed(text, end);
    return dateValue(days);
  }
  if (kind === 'datetime') {
    const days = dayOf(text);
    if (days !== undefined) return datetimeValue(days * MS_PER_DAY);
    if (end === text.length && text.includes('T')) return datetimeValue(instantOf(ctx, text));
    if (end === text.length && end > 0) throw new NotImplementedError(`JSON.deserialize of '${text}' into Datetime`, ctx.loc);
    throw malformed(text, end);
  }
  if (end !== text.length) throw malformed(text, end);
  const ms = parseIsoTime(text);
  if (ms === undefined) throw malformed(text, end);
  if (text.endsWith('Z')) return timeValue(ms);
  return timeValue((((localToUtc(ctx.user().timeZone, ms)) % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY);
}
