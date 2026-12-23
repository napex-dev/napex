import { describe, expect, it } from 'vitest';
import { offsetAt } from '../src/date-zones.ts';

const HOUR = 3_600_000;

describe('offsetAt', () => {
  it('changes in the minute the zone does, whatever was asked before', () => {
    // Hebron went to summer time at 00:01 local time, not on a quarter of an hour.
    const change = Date.UTC(2011, 2, 31, 22, 1);
    for (const _ of [1, 2]) {
      expect(offsetAt('Asia/Hebron', change - 1)).toBe(2 * HOUR);
      expect(offsetAt('Asia/Hebron', change)).toBe(3 * HOUR);
    }
  });

  it('is of the zone asked for, at one instant', () => {
    const at = Date.UTC(2026, 6, 1);
    expect(offsetAt('Europe/Copenhagen', at)).toBe(2 * HOUR);
    expect(offsetAt('GMT', at)).toBe(0);
    expect(offsetAt('America/Los_Angeles', at)).toBe(-7 * HOUR);
  });
});
