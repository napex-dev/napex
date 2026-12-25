import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkCase, listCases } from '@napex/conformance';
import { nowMs } from '@napex/apex-model';

describe('a case', () => {
  afterEach(() => vi.useRealTimers());

  it.each(['soql/245-', 'soql/160-', 'tests/Tst_RunAsUserInFormulas'])('%s answers the same whatever the date and hour of the run', (name) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    for (const today of ['2027-06-15T12:00:00Z', '2031-01-01T02:00:00Z']) {
      vi.setSystemTime(new Date(today));
      expect(checkCase(listCases(name)[0]!), today).toMatchObject({ status: 'pass' });
      expect(nowMs(), 'the clock is the machine\'s again').toBe(Date.parse(today));
    }
  });
});
