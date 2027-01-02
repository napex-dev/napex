import { afterEach, describe, expect, it, vi } from 'vitest';
import { Deadline } from './stop.ts';

function checksUntilPast(seconds: number, msPerCheck: number): number {
  let now = 0;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
  const deadline = new Deadline(seconds);
  let checks = 1;
  for (; !deadline.isPast(); checks++) now += msPerCheck;
  expect(deadline.isPast()).toBe(true);
  clock.mockRestore();
  return checks;
}

afterEach(() => void vi.restoreAllMocks());

describe('Deadline', () => {
  it('is past at most one batch of checks late when turns are fast', () => {
    expect(checksUntilPast(1, 0.01) * 0.01).toBeLessThan(1001);
  });

  it('is past soon after its time when each turn is slow', () => {
    expect(checksUntilPast(10, 1000)).toBeLessThanOrEqual(12);
  });
});
