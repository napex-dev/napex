import { describe, expect, it } from 'vitest';
import { nextFireTime } from '../../stdlib/src/cron.ts';

// A Sunday, 10:00 in Copenhagen (winter, UTC+1). The conformance cases (tests/Tst_CronNextFire) check against the org.
const now = Date.UTC(2026, 11, 20, 9, 0, 0);
const next = (cron: string, tz = 'Europe/Copenhagen') => {
  const t = nextFireTime(cron, now, tz);
  return t === null ? null : new Date(t).toISOString();
};

describe('nextFireTime', () => {
  it('reads the first of every month', () => expect(next('0 0 9 1 * ? *')).toBe('2027-01-01T08:00:00.000Z'));
  it('reads the last day of the month', () => expect(next('0 30 23 L * ?')).toBe('2026-12-31T22:30:00.000Z'));
  it('reads weekday names and ranges', () => {
    expect(next('0 0 12 ? * MON-FRI')).toBe('2026-12-21T11:00:00.000Z');
    expect(next('0 0 12 ? * SAT')).toBe('2026-12-26T11:00:00.000Z');
  });
  it('reads numbered weekdays, 1 being Sunday', () => expect(next('0 0 12 ? * 1')).toBe('2026-12-20T11:00:00.000Z'));
  it('reads steps and lists', () => {
    expect(next('0 */15 * * * ?')).toBe('2026-12-20T09:15:00.000Z');
    expect(next('0 0 8,20 * * ?')).toBe('2026-12-20T19:00:00.000Z');
  });
  it('reads a month name and a year', () => {
    expect(next('0 0 0 15 JAN ? 2028')).toBe('2028-01-14T23:00:00.000Z');
    expect(next('0 0 0 15 JAN ? 2020')).toBeNull();
  });
  it('finds a 29 February, and gives up on a day that never comes', () => {
    expect(next('0 0 0 29 2 ?')).toBe('2028-02-28T23:00:00.000Z');
    expect(next('0 0 12 31 4 ?')).toBeNull();
  });
  it('finds a year far off, however far (case tests/Tst_CronYear)', () => {
    expect(next('0 0 1 1 1 ? 2099')).toBe('2099-01-01T00:00:00.000Z');
    expect(next('0 0 * * * ? 2100')).toBe('2099-12-31T23:00:00.000Z');
    expect(next('0 0 12 1 6 ? 2090')).toBe('2090-06-01T10:00:00.000Z');
    expect(next('0 0 1 1 1 ? 2098-2099')).toBe('2098-01-01T00:00:00.000Z');
  });
  it('ignores fields past the seventh', () => expect(next('0 0 2 * * ? 2099 1')).toBe('2099-01-01T01:00:00.000Z'));
  it('does not read what it does not know', () => {
    expect(next('0 0 12 15W * ?')).toBeNull();
    expect(next('0 0 12 ? * 6#3')).toBeNull();
    expect(next('0 0 12 *')).toBeNull();
  });
});
