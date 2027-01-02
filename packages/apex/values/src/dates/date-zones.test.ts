import { describe, expect, it } from 'vitest';
import { formatPattern, localePattern, localToUtc, offsetAt, parseLocaleDate, parseLocaleDatetime } from '../index.ts';

const HOUR = 3_600_000;
const at = (iso: string) => Date.parse(iso);

describe('offsetAt', () => {
  it('reads the offset of a zone at an instant', () => {
    expect(offsetAt('Europe/Paris', at('2024-01-15T12:00:00Z'))).toBe(HOUR);
    expect(offsetAt('Europe/Paris', at('2024-07-01T12:00:00Z'))).toBe(2 * HOUR);
    expect(offsetAt('America/New_York', at('2024-01-15T12:00:00Z'))).toBe(-5 * HOUR);
    expect(offsetAt('GMT', at('2024-01-15T12:00:00Z'))).toBe(0);
  });

  it('changes in the minute the zone does, whatever was asked before', () => {
    const change = Date.UTC(2011, 2, 31, 22, 1);
    for (const _ of [1, 2]) {
      expect(offsetAt('Asia/Hebron', change - 1)).toBe(2 * HOUR);
      expect(offsetAt('Asia/Hebron', change)).toBe(3 * HOUR);
    }
  });
});

describe('localToUtc', () => {
  it('converts a plain local time', () => {
    expect(localToUtc('Europe/Paris', at('2024-01-15T09:00:00Z'))).toBe(at('2024-01-15T08:00:00Z'));
    expect(localToUtc('Europe/Paris', at('2024-07-01T09:00:00Z'))).toBe(at('2024-07-01T07:00:00Z'));
  });

  it('reads a repeated time as the earlier one, or the later when asked', () => {
    expect(localToUtc('Europe/Paris', at('2024-10-27T02:30:00Z'))).toBe(at('2024-10-27T00:30:00Z'));
    expect(localToUtc('Europe/Paris', at('2024-10-27T02:30:00Z'), 'later')).toBe(at('2024-10-27T01:30:00Z'));
  });

  it('shifts a time in the spring-forward gap by the offset from before it', () => {
    expect(localToUtc('Europe/Paris', at('2024-03-31T02:30:00Z'))).toBe(at('2024-03-31T01:30:00Z'));
  });

  it('uses the offset from before the transition for an ambiguous time', () => {
    expect(localToUtc('Europe/Paris', at('2024-10-27T02:30:00Z'))).toBe(at('2024-10-27T00:30:00Z'));
  });
});

describe('a Datetime as text', () => {
  const ms = at('2024-03-31T00:30:15Z');
  const written = (zone: string, locale: string) => formatPattern(localePattern('datetime', locale), ms, zone, { locale, language: 'en_US' });

  it('is written in the zone and the locale given', () => {
    expect(written('Europe/Paris', 'da_DK')).toBe('31.03.2024 01.30');
    expect(written('America/New_York', 'en_US')).toBe('3/30/2024, 8:30 PM');
  });

  it('leaves other locales and pattern letters as gaps', () => {
    expect(() => written('GMT', 'fr_FR')).toThrow('format in the locale fr_FR');
    expect(() => formatPattern('EEE', ms, 'GMT', { locale: 'da_DK', language: 'en_US' })).toThrow('the date pattern letter EEE');
    expect(() => formatPattern('MMM', ms, 'GMT', { locale: 'fr_CA', language: 'fr' })).toThrow('the date pattern letter MMM in the locale fr_CA');
    expect(() => formatPattern('MMM', ms, 'GMT', { locale: 'fr_FR', language: 'it' })).toThrow('and the language it');
    expect(() => parseLocaleDate('1/15/2024', 'fr_FR')).toThrow('Date.parse in the locale fr_FR');
    expect(() => parseLocaleDatetime('1/15/2024, 9:00 AM', 'fr_FR')).toThrow('Datetime.parse in the locale fr_FR');
  });
});
