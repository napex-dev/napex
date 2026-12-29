import { describe, expect, it } from 'vitest';
import { HeapMeter } from './heap-meter.ts';

const MB = 1_000_000;

function meter(mode: 'strict' | 'warn', limit = 10 * MB) {
  const heap = { held: 0, measured: 0 };
  const m = new HeapMeter(mode, () => (heap.measured++, heap.held), () => limit);
  const hold = (bytes: number) => ((heap.held += bytes), m.allocate(bytes));
  const holdUntilStopped = (bytes: number, times: number) => {
    for (let i = 0; i < times; i++) {
      const stopped = hold(bytes);
      if (stopped) return stopped;
    }
    return undefined;
  };
  return { m, heap, holdUntilStopped };
}

describe('HeapMeter', () => {
  it('stops a strict run that holds more than the limit once 50 MiB have been allocated', () => {
    const { heap, holdUntilStopped } = meter('strict');
    expect(holdUntilStopped(100_000, 600)?.message).toBe('Apex heap size too large: 52500000');
    expect(heap.held).toBe(52_500_000);
  });

  it('lets a strict run hold more than the limit before that', () => {
    const { m, holdUntilStopped } = meter('strict');
    expect(holdUntilStopped(100_000, 240)).toBeUndefined();
    expect(m.read()).toBe(24 * MB);
  });

  it('never stops a warn run and keeps its highest size over the limit', () => {
    const { m, holdUntilStopped } = meter('warn');
    expect(holdUntilStopped(100_000, 600)).toBeUndefined();
    m.settle();
    expect(m.over).toEqual({ bytes: 60 * MB, limit: 10 * MB });
    expect(m.peak).toBe(60 * MB);
  });

  it('does not count what was let go', () => {
    const { m } = meter('strict');
    for (let i = 0; i < 2000; i++) expect(m.allocate(100_000)).toBeUndefined();
    expect(m.over).toBeUndefined();
  });

  it('measures seldom while little is allocated, and not at all for each read of a loop', () => {
    const { m, heap } = meter('warn');
    for (let i = 0; i < 9999; i++) m.allocate(100);
    expect(heap.measured).toBe(0);
    for (let i = 0; i < 50_000; i++) m.read();
    expect(heap.measured).toBeLessThanOrEqual(1500);
  });

  it('sees a size over the limit that is let go before the end', () => {
    const { m, heap, holdUntilStopped } = meter('warn');
    holdUntilStopped(100_000, 150);
    heap.held = 0;
    m.settle();
    expect(m.over!.bytes).toBeGreaterThan(10 * MB);
  });

  it('sees what a caller held a little over the limit', () => {
    const { m, heap, holdUntilStopped } = meter('warn');
    holdUntilStopped(100_000, 115);
    heap.held = 0;
    m.settle();
    expect(m.over!.bytes).toBeGreaterThan(10 * MB);
  });

  it('sees within 100 reads that memory was let go, however many reads came before', () => {
    const { m, heap, holdUntilStopped } = meter('warn');
    holdUntilStopped(100_000, 50);
    for (let i = 0; i < 5000; i++) m.read();
    heap.held = 0;
    let reads = 1;
    while (m.read() > 0) reads += 1;
    expect(reads).toBeLessThanOrEqual(100);
  });

  it('counts the 50 MiB of a job apart from those around it', () => {
    const { m, holdUntilStopped } = meter('strict', 25 * MB);
    expect(holdUntilStopped(100_000, 300)).toBeUndefined();
    expect(m.inJob(() => holdUntilStopped(100_000, 500))).toBeUndefined();
    expect(holdUntilStopped(100_000, 300)?.message).toContain('Apex heap size too large');
  });

  it('stops with a Gap when code reads on and the size does not grow', () => {
    const { m } = meter('warn');
    expect(() => {
      for (;;) m.read();
    }).toThrow('code that waits for Limits.getHeapSize() to grow');
  });
});
