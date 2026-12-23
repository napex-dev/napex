// The clock of the runs: the machine's, ahead of it where a test waited for time to pass by reading the clock over and over (docs/explanation/design/tests.md).

import type { NativeContext } from './index.ts';

/** How far the clock is ahead, in ms. Never set back: time goes one way for every run of the process. */
let ahead = 0;

/** The time now, in ms since 1970. */
export const nowMs = (): number => Date.now() + ahead;

const READS: object = { name: 'ClockReads' };
/** Reads of the clock by one test method after which it is taken to wait: from there each read is a millisecond on. */
const WAITING = 10_000;

/** The time now for Apex code that asks for it. A test that waits in a loop (`while (System.now().getTime() < end) {}`) is not made to wait the time out. */
export function readClock(ctx: NativeContext): number {
  if (ctx.runningTest()) {
    const reads = ctx.runState(READS, () => ({ count: 0 }));
    if (++reads.count > WAITING) ahead++;
  }
  return nowMs();
}
