// Reading a date or a time from text: ISO 8601, and the user's locale spelling for Date.parse and Datetime.parse, for the locales recorded (cases dates/071, tests/Tst_ParseUnderRunAs).

import { ApexException, NotImplementedError, MS_PER_DAY, civil, dayNumber, nowMs, isoDate, type SourceLoc } from '@napex/apex-model';

interface Spelling {
  date: RegExp;
  time: RegExp;
}

const SPELLINGS: Record<string, Spelling> = {
  en_US: { date: /^(?<month>\d{1,2})\/(?<day>\d{1,2})\/(?<year>\d+)/, time: /^, (?<hour>\d{1,2}):(?<minute>\d{2}) (?<half>AM|PM)$/ },
  da_DK: { date: /^(?<day>\d{1,2})\.(?<month>\d{1,2})\.(?<year>\d+)/, time: /^ (?<hour>\d{1,2})\.(?<minute>\d{2})$/ },
};

function spellingOf(method: string, locale: string, loc?: SourceLoc): Spelling {
  const spelling = SPELLINGS[locale];
  if (!spelling) throw new NotImplementedError(`${method} in the locale ${locale}`, loc);
  return spelling;
}

function typedDay(month: string, day: string, year: string, loc?: SourceLoc): number | undefined {
  if (year.length !== 2 && year.length !== 4) throw new NotImplementedError(`a date with the year ${year}`, loc);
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

function datePart({ date }: Spelling, text: string, loc?: SourceLoc): { days: number; rest: string } | undefined {
  const m = date.exec(text);
  const days = m ? typedDay(m.groups!.month!, m.groups!.day!, m.groups!.year!, loc) : undefined;
  return days === undefined ? undefined : { days, rest: text.slice(m![0].length) };
}

export function parseLocaleDate(text: string, locale: string, loc?: SourceLoc): number {
  const found = datePart(spellingOf('Date.parse', locale, loc), text, loc);
  if (!found || found.rest !== '') throw new ApexException('System.TypeException', `Invalid date: ${text}`);
  return found.days;
}

export function parseLocaleDatetime(text: string, locale: string, loc?: SourceLoc): number {
  const spelling = spellingOf('Datetime.parse', locale, loc);
  const invalid = () => new ApexException('System.TypeException', `Invalid date/time: ${text}`);
  const found = datePart(spelling, text, loc);
  const time = found && spelling.time.exec(found.rest)?.groups;
  if (!found || !time) throw invalid();
  const [hour, minute, half] = [Number(time.hour), Number(time.minute), time.half];
  if (!half && hour > 23) throw invalid();
  if (minute > 59 || (half && (hour < 1 || hour > 12))) throw new NotImplementedError(`Datetime.parse of '${text}'`, loc);
  return found.days * MS_PER_DAY + ((half ? (hour % 12) + (half === 'PM' ? 12 : 0) : hour) * 60 + minute) * 60_000;
}

const validTimeOfDay = (h: number, mi: number, s: number) => h < 24 && mi < 60 && s < 60;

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

export function parseIsoDate(text: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return undefined;
  const days = dayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
  return isoDate(days) === text ? days : undefined;
}

export function parseIsoTime(text: string): number | undefined {
  const m = /^(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z?$/.exec(text);
  if (!m || !validTimeOfDay(Number(m[1]), Number(m[2]), Number(m[3]))) return undefined;
  return ((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] ?? '0').padEnd(3, '0'));
}
