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

const CHECKS_PER_LOOK = 64;

export class Timer {
  readonly seconds: number;
  private readonly end: number;
  private untilLook = CHECKS_PER_LOOK;

  constructor(seconds: number) {
    this.seconds = seconds;
    this.end = performance.now() + seconds * 1000;
  }

  isOver(): boolean {
    if (--this.untilLook > 0) return false;
    if (performance.now() >= this.end) return true;
    this.untilLook = CHECKS_PER_LOOK;
    return false;
  }
}

let flag: Int32Array | undefined;
let running = 0;

export function stoppable(shared: Int32Array, run: number): void {
  flag = shared;
  running = run;
}

export function checkStop(): void {
  if (flag !== undefined && Atomics.load(flag, 0) === running) throw new ApexStopped();
}
