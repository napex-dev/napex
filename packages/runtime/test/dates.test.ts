import { describe, expect, it } from 'vitest';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';
import { localToUtc, offsetAt } from '../../stdlib/src/dates.ts';

const run = (code: string, user = { timeZone: 'Europe/Paris', locale: 'da_DK' }) => {
  const r = createRuntime({ plugins: stdlib, user }).runAnonymous(code);
  return r.notImplemented ?? r.debug.map((d) => d.message).join('\n');
};

const HOUR = 3_600_000;
const at = (iso: string) => Date.parse(iso);

describe('time zone conversion', () => {
  it('reads the offset of a zone at an instant', () => {
    expect(offsetAt('Europe/Paris', at('2024-01-15T12:00:00Z'))).toBe(HOUR);
    expect(offsetAt('Europe/Paris', at('2024-07-01T12:00:00Z'))).toBe(2 * HOUR);
    expect(offsetAt('America/New_York', at('2024-01-15T12:00:00Z'))).toBe(-5 * HOUR);
    expect(offsetAt('GMT', at('2024-01-15T12:00:00Z'))).toBe(0);
  });

  it('converts a plain local time', () => {
    expect(localToUtc('Europe/Paris', at('2024-01-15T09:00:00Z'))).toBe(at('2024-01-15T08:00:00Z'));
    expect(localToUtc('Europe/Paris', at('2024-07-01T09:00:00Z'))).toBe(at('2024-07-01T07:00:00Z'));
  });

  it('shifts a time in the spring-forward gap by the offset from before it', () => {
    expect(localToUtc('Europe/Paris', at('2024-03-31T02:30:00Z'))).toBe(at('2024-03-31T01:30:00Z'));
  });

  it('uses the offset from before the transition for an ambiguous time', () => {
    // 02:30 on 2024-10-27 happens twice in Paris; the first is still CEST (+2).
    expect(localToUtc('Europe/Paris', at('2024-10-27T02:30:00Z'))).toBe(at('2024-10-27T00:30:00Z'));
  });
});

describe('Date, Datetime and Time operators', () => {
  it('adds and subtracts days', () => {
    expect(run(`System.debug(Date.newInstance(2024, 2, 28) + 2); System.debug(Date.newInstance(2024, 3, 1) - 1);`)).toBe('2024-03-01 00:00:00\n2024-02-29 00:00:00');
    expect(run(`Datetime g = Datetime.newInstanceGmt(2024, 3, 31, 0, 30, 15); System.debug(g + 1); System.debug(g - 0.5);`)).toBe('2024-04-01 00:30:15\n2024-03-30 12:30:15');
  });

  it('compares and equates values of one kind', () => {
    expect(run(`Time t = Time.newInstance(8, 0, 0, 0); System.debug((t < Time.newInstance(9, 0, 0, 0)) + ' ' + (t == Time.newInstance(8, 0, 0, 0)) + ' ' + (t != t.addHours(1)));`)).toBe('true true true');
    expect(run(`Date a = Date.newInstance(2024, 1, 1); System.debug((a >= a) + ' ' + (a > a.addDays(1)) + ' ' + (a <= a.addDays(1)));`)).toBe('true false true');
  });

  it('does not guess what mixed kinds do', () => {
    expect(run(`Time a = Time.newInstance(1, 0, 0, 0); Datetime b = Datetime.newInstanceGmt(2024, 1, 1); System.debug(a < b);`)).toContain('not implemented');
    expect(run(`Date a = Date.newInstance(2024, 1, 1); System.debug(a + 0.5);`)).toContain('not implemented');
  });
});

describe('the user settings', () => {
  const code = `Datetime g = Datetime.newInstanceGmt(2024, 3, 31, 0, 30, 15); System.debug(String.valueOf(g)); System.debug(g.format()); System.debug(Date.newInstance(2024, 2, 28).format());`;

  it('prints in the user time zone and locale', () => {
    expect(run(code)).toBe('2024-03-31 01:30:15\n31.03.2024 01.30\n28.02.2024');
    expect(run(code, { timeZone: 'America/New_York', locale: 'en_US' })).toBe('2024-03-30 20:30:15\n3/30/2024, 8:30 PM\n2/28/2024');
  });

  it('is GMT and en_US by default', () => {
    const r = createRuntime({ plugins: stdlib }).runAnonymous(`System.debug(String.valueOf(Datetime.newInstance(2024, 1, 15, 9, 0, 0)));`);
    expect(r.debug[0]!.message).toBe('2024-01-15 09:00:00');
  });

  it('leaves other locales and pattern letters as gaps', () => {
    expect(run(code, { timeZone: 'GMT', locale: 'fr_FR' })).toContain('not implemented');
    expect(run(`System.debug(Datetime.newInstanceGmt(2024, 1, 1).formatGmt('EEE'));`)).toContain('not implemented');
  });
});
