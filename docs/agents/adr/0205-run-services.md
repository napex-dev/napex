# A run has its own clock, job queue and optional Gap census

## Context

Tests can wait for time to pass by reading the clock in a loop, queue async jobs, and be run as a census that goes on past Gaps.

## Decision

The clock only moves forward and, after many reads in one test method, advances a millisecond per read. Async jobs run at Test.stopTest or the end of the method, and never in anonymous Apex. A census records each Gap and goes on with an assumed value, and aborts a method whose Gap repeats so often that a loop is probably endless.

## Consequences

Census results are a report, never a verdict. A run without a census stops at a Gap. The abort is not a NotImplementedError, so no census catch site takes it.

## In the code

- `packages/apex/model/src/census.ts`, `CensusAbort`: Thrown when one Gap repeats so often that the assumed value has probably made a loop endless. Not a NotImplementedError, so no census catch site takes it; the test entry ends the method with it.
- `packages/apex/model/src/census.ts`, `Census`: Collects the Gaps of one method at a time. One instance belongs to one runtime and reaches the catch sites through the interpreter and `ProgramPort.census`; a run without a census has none, so a Gap stops it as ever.
- `packages/apex/model/src/clock.ts`, `ahead`: How far the clock is ahead of the machine's, in ms. Within a run of Apex time goes one way; only `setClock` moves it back, and hands out the way back to where it was: test files that share a worker share the clock.
- `packages/apex/model/src/clock.ts`, `WAITING`: Reads of the clock by one test method after which it is taken to wait: from there each read is a millisecond on.
- `packages/apex/model/src/clock.ts`, `readClock`: The time now for Apex code that asks for it. A test that waits in a loop (`while (System.now().getTime() < end) {}`) is not made to wait the time out.
- `packages/apex/model/src/contract.ts`, `ProgramPort.copy`: A copy of a value as an async job gets it: objects and collections copied all the way down, shared references kept shared, as serialization does.
- `packages/conformance/src/kinds.ts`, `RUNS_AT`: Every case runs at one instant, after the org of the org data was made (cases soql/160) and in the weeks the cases were first recorded: 09:00 UTC, when Los Angeles, Paris and UTC are on one day, Kiritimati is too and Pago Pago is not, as when tests/Tst_RunAsUserInFormulas was recorded. A case that answers by the year, such as a fiscal year of `CreatedDate`, would otherwise change with the calendar.
