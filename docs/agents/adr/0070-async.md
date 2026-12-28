# Async jobs are queued and run later, each on copies and its own stack

## Context

The org runs async work after the code that queued it.

## Decision

Jobs run at Test.stopTest or when a method ends, scheduled jobs after the others. Arguments and job objects are copied as serialization would copy them, stubs included.

## Consequences

A job's failure trace shows only the job.

## In the code

- `packages/apex/interpreter/src/index.ts`, `newRuntime.runTests`: Async jobs not run by Test.stopTest run when the method ends (docs/explanation/design/tests.md).
- `packages/org/src/jobs/queue.ts`, `runQueued`: Runs every queued async job, and the jobs they queue, in order: at Test.stopTest, and when a test method ends (docs/explanation/design/tests.md). Each job runs on a call stack of its own, so a failure's stack trace shows only the job.
- `packages/org/src/jobs/queue.ts`, `nextJob`: Takes the next job off the queue: a scheduled job runs after the other queued ones (case tests/Tst_ScheduleMore orderWithQueueable).
- `packages/org/src/jobs/future.ts`, `callFuture`: Queues a call of a @future method, with copies of its arguments (cases tests/Tst_Future).
- `packages/apex/interpreter/src/calls/objects.ts`, `copy`: A value as an async job gets it, serialized and read back: objects copied all the way down, an object reached twice copied once. Enum constants, Types and SObjectTypes are values, not copied.
- `packages/apex/interpreter/src/calls/stubs.ts`, `stubCopy`: A job's copy of a stub: a stub whose provider is a copy of the provider (case tests/Tst_StubInJob). undefined for any other object.
- `packages/org/src/records/run/run-state.ts`, `JobState.droppedNames`: Names whose scheduled job an undo dropped, matched by exact case. A later job of such a name is accepted and then aborted instead of run: odd, but what the org does, so do not "fix" it by running the job (cases tests/Tst_JobsAfterUndo, tests/Tst_JobsAfterUndoNext).
- `packages/org/src/jobs/queue.ts`, `jobsAtEnd`: The runtime says when a test method or a live org's transaction ended, and this decides what happens to the queue. Anonymous Apex outside a live org never asks, so its jobs never run.
