// Interpreter: what ends Apex from outside, checked at every loop turn and method call: a host on another thread that asks for it (docs/explanation/design/preview.md), and the time a test may take (docs/explanation/design/tests.md).

import type { StackFrame } from '@napex/apex-model';

export class ApexStopped extends Error {
  constructor() {
    super('the Apex was stopped');
  }
}

export class ApexTimedOut extends Error {
  readonly frames: readonly StackFrame[];

  constructor(seconds: number, frames: readonly StackFrame[]) {
    super(`Napex stopped this test after ${seconds} s, which is no limit of an org. --timeout changes how long a test may take`);
    this.frames = frames;
  }
}

const MOST_CHECKS_PER_LOOK = 64;

const SLOW_MS = 1;

export class Deadline {
  readonly seconds: number;
  private readonly end: number;
  private lastLook: number;
  private checksPerLook = 1;
  private untilLook = 1;

  constructor(seconds: number) {
    this.seconds = seconds;
    this.lastLook = performance.now();
    this.end = this.lastLook + seconds * 1000;
  }

  isPast(): boolean {
    if (--this.untilLook > 0) return false;
    const now = performance.now();
    if (now >= this.end) return true;
    this.checksPerLook = now - this.lastLook > SLOW_MS ? 1 : Math.min(this.checksPerLook * 2, MOST_CHECKS_PER_LOOK);
    this.untilLook = this.checksPerLook;
    this.lastLook = now;
    return false;
  }
}

let flag: Int32Array | undefined;
let running = 0;

export function stoppable(shared: Int32Array, run: number): void {
  flag = shared;
  running = run;
}

export function checkHostStop(): void {
  if (flag !== undefined && Atomics.load(flag, 0) === running) throw new ApexStopped();
}
