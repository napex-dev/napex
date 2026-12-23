// Interpreter: the stop a host on another thread can ask for while Apex runs, checked at every loop turn and method call (docs/explanation/design/preview.md).

/** Thrown when the running work was asked to stop. No Apex catches it and no finally block runs, as it is no ApexException. */
export class ApexStopped extends Error {
  constructor() {
    super('the Apex was stopped');
  }
}

/** Memory shared with the host, which writes there the number of the work to stop. Unset outside a preview. */
let flag: Int32Array | undefined;
let running = 0;

/** What runs on this thread from now on is work number `run` (above 0), stopped when the host stores that number in `shared`. */
export function stoppable(shared: Int32Array, run: number): void {
  flag = shared;
  running = run;
}

export function checkStop(): void {
  if (flag !== undefined && Atomics.load(flag, 0) === running) throw new ApexStopped();
}
