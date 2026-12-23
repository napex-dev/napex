import { afterEach, describe, expect, it, vi } from 'vitest';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { flowClock } from '../src/flow-clock.ts';

const as = (timeZone: string) => nativeContext({ user: () => ({ timeZone, locale: 'en_US' }) });

describe('flowClock', () => {
  afterEach(() => vi.useRealTimers());

  it('is today in the running user\'s time zone, now as the instant', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T07:50:00Z'));
    const utc = flowClock(as('GMT'));
    const la = flowClock(as('America/Los_Angeles'));
    const kiritimati = flowClock(as('Pacific/Kiritimati'));
    expect(utc.days).toBe(Date.UTC(2026, 11, 21) / 86_400_000);
    expect(la.days).toBe(utc.days - 1);
    expect(kiritimati.days).toBe(utc.days);
    expect(la.ms).toBe(Date.UTC(2026, 11, 21, 7, 50));
  });
});
