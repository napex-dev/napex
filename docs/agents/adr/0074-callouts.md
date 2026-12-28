# Callout limits and blocks are tracked per transaction-like context

## Context

The org blocks a callout after DML or a savepoint, and jobs without Database.AllowsCallouts are refused with different errors by kind.

## Decision

Callout state (count, pending DML, savepoint, refusal) is saved and replaced around each async job, and Test.startTest and stopTest clear the blocks.

## Consequences

A job's DML does not block the test's callouts and the test's DML does not block the job's. Each refusal keeps its own exception type and message.

## In the code

- `packages/org/src/records/run/limit-context.ts`, `inLimitContext`: An async job's limits and callout state are its own.
- `packages/org/src/jobs/queue.ts`, `calloutRefusal`: Why a job of this class may make no callout: it does not implement Database.AllowsCallouts (case tests/Tst_FutureCallout).
- `packages/apex/classes/src/system/async.ts`, `asyncClasses.register.absentStatics`: Recorded as a compile error in the org (cases objects/104).
- `packages/org/src/records/run/run-state.ts`, `CalloutState.counts`: Callouts made, per limit context: the method's, then Test.startTest's.
- `packages/org/src/records/run/run-state.ts`, `CalloutState.pendingDml`: DML since the run began or Test.startTest/stopTest last ran: "uncommitted work pending".
- `packages/org/src/records/run/run-state.ts`, `CalloutState.savepoint`: A savepoint was set since then: "All active Savepoints must be released".
- `packages/org/src/records/run/run-state.ts`, `CalloutState.refusal`: Why the running job may make no callout, or null.
- `packages/org/src/records/run/callouts.ts`, `Refusal`: An async job that may not call out.
- `packages/org/src/records/run/callouts.ts`, `refusedCallout`: What a callout in such a job throws (cases tests/Tst_FutureCallout, tests/Tst_ScheduleMore callout).
- `packages/org/src/records/run/callouts.ts`, `refusedCallout`: A batch without Database.AllowsCallouts has a callout limit of 0.
- `packages/org/src/records/run/callouts.ts`, `refusedCallout`: A Queueable without Database.AllowsCallouts gets the message of a future without callout=true.
- `packages/org/src/records/run/callouts.ts`, `markSavepoint`: Marks a savepoint as set, which blocks callouts (case tests/Tst_HttpDml).
- `packages/org/src/records/run/org-run.ts`, `pendingDml`: Database.rollback: DML since the savepoint is undone, so only what was pending at the savepoint still is; the savepoint stays active. A refused DML stays pending.
- `packages/org/src/records/run/limit-context.ts`, `openCallouts`: Gives an async job callout state of its own: the test's DML, savepoints and counts do not reach it, nor its DML the test after (cases tests/Tst_AsyncIsolation).
