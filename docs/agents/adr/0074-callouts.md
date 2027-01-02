# Callout limits and blocks are tracked per transaction-like context

## Context

The org blocks a callout after DML or a savepoint, and jobs without Database.AllowsCallouts are refused with different errors by kind.

## Decision

Callout state (count, pending DML, savepoint, refusal) is opened afresh for each async job, and Test.startTest and stopTest clear the blocks. `@TestSetup` and each job it queues are transactions in a row: starting one commits the one before, and what the last one left pending blocks the test method until Test.startTest. A finalizer belongs to the transaction of its job. Queueing any job but a future leaves work pending, and an aborted job commits nothing. A publish callback runs after Test.stopTest has closed its context, in that of the test method.

## Consequences

A job's DML does not block the test's callouts after Test.stopTest and the test's DML does not block the job's. A job queued in `@TestSetup` frees the test method from setup's own DML, and blocks it with the job's. Each refusal keeps its own exception type and message.

## In the code

- `packages/org/src/records/run/limit-context.ts`, `inLimitContext`: An async job's limits and callout state are its own.
- `packages/org/src/jobs/queue.ts`, `calloutRefusal`: Why a job of this class may make no callout: it does not implement Database.AllowsCallouts (case tests/Tst_FutureCallout).
- `packages/apex/classes/src/system/async.ts`, `asyncClasses.register.absentStatics`: Recorded as a compile error in the org (cases objects/104).
- `packages/org/src/records/run/run-state.ts`, `CalloutState.counts`: Callouts made, per limit context: the method's, then Test.startTest's.
- `packages/org/src/records/run/run-state.ts`, `CalloutState.pendingDml`: DML since the run began, a job started or Test.startTest/stopTest last ran: "uncommitted work pending". A test method begins with what `@TestSetup` left (cases tests/Tst_CalloutSetup*); a savepoint does not reach it (case tests/Tst_CalloutSetupSavepoint).
- `packages/org/src/records/run/run-state.ts`, `CalloutState.savepoint`: A savepoint was set since then: "All active Savepoints must be released".
- `packages/org/src/records/run/run-state.ts`, `CalloutState.refusal`: Why the running job may make no callout, or null.
- `packages/org/src/records/run/callouts.ts`, `Refusal`: An async job that may not call out.
- `packages/org/src/records/run/callouts.ts`, `refusedCallout`: What a callout in such a job throws (cases tests/Tst_FutureCallout, tests/Tst_ScheduleMore callout).
- `packages/org/src/records/run/callouts.ts`, `refusedCallout`: A batch without Database.AllowsCallouts has a callout limit of 0.
- `packages/org/src/records/run/callouts.ts`, `refusedCallout`: A Queueable without Database.AllowsCallouts gets the message of a future without callout=true.
- `packages/org/src/records/run/callouts.ts`, `markSavepoint`: Marks a savepoint as set, which blocks callouts (case tests/Tst_HttpDml).
- `packages/org/src/records/run/org-run.ts`, `pendingDml`: Database.rollback: DML since the savepoint is undone, so only what was pending at the savepoint still is; the savepoint stays active. A refused DML stays pending.
- `packages/org/src/records/run/limit-context.ts`, `openCallouts`: Gives an async job callout state of its own: the test's DML, savepoints and counts do not reach it (case tests/Tst_AsyncIsolation). What it leaves pending stays so until the next commit.
- `packages/org/src/records/run/limit-context.ts`, `commitWork`: Nothing is pending after a commit: before each queued job, before each transaction of a batch and at both ends of a test (cases tests/Tst_CalloutSetupSavesThenIdle, Tst_CalloutSetupIdleThenSaves, Tst_CalloutSetupBatchStart, Tst_CalloutSetupBatchFinish).
- `packages/org/src/jobs/job-host.ts`, `Job.aborted`: Whether the job was aborted before its turn: it then starts no transaction, so what was pending stays pending (cases tests/Tst_CalloutSetupAbort, Tst_CalloutSetupInsertAbort, Tst_CalloutSetupAbortBatch, Tst_CalloutSetupAbortSchedule).
- `packages/org/src/records/run/callouts.ts`, `markDml`: Also called when a Queueable, batch or scheduled job is queued; a future leaves nothing pending (case tests/Tst_CalloutAfterQueueing).
- `packages/org/src/records/run/callouts.ts`, `callOutToWebService`: Pending DML and savepoints block it as they block Http.send (cases tests/Tst_CalloutWebServicePending, Tst_CalloutSetupWebService).
- `packages/org/src/jobs/start-stop.ts`, `stopTest`: Publish callbacks run once the jobs are committed. They share one transaction, so a save in one blocks a callout in the next, and it is committed before the test goes on (case tests/Tst_PublishCallbackCallout).
- `packages/org/src/jobs/scheduled.ts`, `enqueueScheduled`: A job of an inner class does nothing at Test.stopTest, yet setup's work is committed before it (case tests/Tst_CalloutSetupInsertSchedule).
