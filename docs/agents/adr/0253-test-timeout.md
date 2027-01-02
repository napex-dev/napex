# A run looks at the clock itself to stop a test that never ends

## Context

One endless test made `napex test` hang without naming it. An org ends such a test at its CPU limit, which Napex does not count.

## Decision

Each test method, and the `@TestSetup` of a class, may take `--timeout` seconds of real time, 60 by default. The check that lets the preview stop Apex also looks at the clock, and throws an error no Apex catches. The method fails with `timedOut`, never as a Gap. In a census, a method that ran past a Gap first stays a Gap, as it went on with assumed values. Only `napex test` sets a limit; the preview has its own.

Rejected: ending the worker from outside, which loses the class's other results and the line, and does nothing on one thread; and Node's `vm` timeout, which ends JavaScript between any two instructions and may leave state that classes share half written.

## Consequences

A loop that runs Apex or flow steps without `Run.checkStop` is not stopped. A native method that never returns is not stopped either. A loop that fills the memory first ends the process or its worker.

## In the code

- `packages/apex/interpreter/src/run/stop.ts`, `ApexTimedOut`: Carries the stack from where it was thrown, as the frames are gone when the test's result is made.
- `packages/apex/interpreter/src/run/stop.ts`, `MOST_CHECKS_PER_LOOK`: Reading the clock costs more than a loop turn, so a run of fast turns reads it at every 64th check. The number doubles from 1 and goes back to 1 when turns are slow: 64 large saves would overrun the limit by minutes. Past the end every check throws.
- `packages/apex/interpreter/src/run/run.ts`, `Run.checkStop`: Takes the place of the loop, since an empty loop never moves `here`.
- `packages/flow/src/running/scheduler.ts`, `advance`: A flow whose connectors lead back to an earlier element runs no Apex, so each step checks.
