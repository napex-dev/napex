// Interpreter: the stop a host on another thread can ask for while Apex runs, checked at every loop turn and method call (docs/explanation/design/preview.md).

export class ApexStopped extends Error {
  constructor() {
    super('the Apex was stopped');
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
