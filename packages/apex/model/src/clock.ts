// The clock of the runs: the machine's, ahead of it where a test waited for time to pass by reading the clock over and over, or a conformance case waited between transactions (docs/explanation/design/tests.md).

import type { NativeContext } from './contract.ts';

let ahead = 0;

export const nowMs = (): number => Date.now() + ahead;

export const passTime = (ms: number): void => void (ahead += ms);

export function setClock(ms: number): () => void {
  const was = ahead;
  ahead = ms - Date.now();
  return () => void (ahead = was);
}

const READS: object = { name: 'ClockReads' };
const WAITING = 10_000;

export function readClock(ctx: NativeContext): number {
  if (ctx.runningTest()) {
    const reads = ctx.runState(READS, () => ({ count: 0 }));
    if (++reads.count > WAITING) ahead++;
  }
  return nowMs();
}
