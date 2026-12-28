# The live org preview models separate transactions and warns where it answers without a recording

## Context

A preview keeps one org alive across calls, so jobs, caches and mocks outlive a transaction, which tests never show.

## Decision

Batch parts, futures, caches and callout mocks are handled per transaction. The rule for each answer is 0248.

## Consequences

Live-only paths are guarded by runningLive and do not change test behaviour.

## In the code

- `packages/org/src/jobs/future.ts`, `callFuture.row`: A future method's row in a live org, where a component may poll it: a test run makes none (docs/explanation/design/tests.md). Returns what sets its outcome, or nothing outside a live org. Recorded: Queued, then Completed or Failed with the first error (case async/001).
- `packages/apex/classes/src/system/async-request.ts`, `liveQuiddity`: A live org's quiddity: a future and a Queueable name their own. A call from a component and a batch are Gaps (Gap `Request.getQuiddity() in a component's call`; Gap `Request.getQuiddity() in a batch job`).
- `packages/apex/classes/src/system/async-request.ts`, `defineRequest`: One request id per run; in a test the quiddity is RUNTEST_SYNC, also in jobs and finalizers.
- `packages/org/src/jobs/scheduled.ts`, `schedule.runningLive`: A live org's earlier transactions are known by their rows.
- `packages/org/src/jobs/batch/batch-live.ts`, `MAX_LOCATOR_SCOPE`: The largest scope a QueryLocator's execute runs with. More rows than that in one part stop with a Gap (Gap `a batch scope over 2000 rows of a query locator`).
- `packages/org/src/jobs/batch/batch-live.ts`, `startBatch.held`: With Database.Stateful an execute that succeeds hands its state on; one that fails hands on nothing. Without it each part gets the job as enqueued.
- `packages/org/src/records/run/platform-cache/carry.ts`, `REVIVED`: This transaction's rebound copies, by the value they were made from. Not carried.
- `packages/org/src/records/run/run-state.ts`, `CalloutState.mock`: The HttpCalloutMock of Test.setMock; undefined if none was set, null if it was set to null.
