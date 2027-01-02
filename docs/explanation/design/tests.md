# Tests

## Each test method is a run of its own

Every method runs in a new `Run`, so statics, limits and native-class state start fresh. Resetting one run was rejected: a missed piece of state leaks between methods.

`@TestSetup` runs once. A native class whose state should reach the methods passes `carry` to `runState`, which copies it for each. When setup throws, every method fails with setup's exception. Methods run in name order, which cannot change a result because they share nothing.

## Async jobs run at `Test.stopTest`

`@future` calls, Queueables and batches wait in a queue of the run, which `org/jobs` owns. `Test.stopTest` runs them, and so does the end of the method. A job runs in the same interpreter, because the org's jobs share the test's statics, but on an empty call stack. It gets a deep copy of its arguments, made when it is queued. An exception in that copy is not the one queued: what it keeps depends on its type (`copyState`, cases async/015, 017, 038). A result the org cannot serialize (`notSerializable`) stops the copy. A queueable refuses the job, `executeBatch` throws and leaves a Failed row, and a scheduled job or batch fails at `Test.stopTest` (tests/Tst_UnserializableJobs, cases async/006, 007, 010, 013). A stateful batch in a test reads back a copy of itself after start and each execute, as the org serializes it: transient fields are lost and an AccessLevel or a SaveResult it kept no longer equals the original (tests/Tst_StatefulBatchKeeps, Tst_StatefulBatchEquality). Elsewhere the refusal stays a Gap.

- A `@future` that a Queueable or its finalizer calls never runs in a test (tests/Tst_AsyncDropped, Tst_FutureFromJobs). A chain of more than 200 jobs, each queued by the one before, is a Gap (tests/Tst_LongJobChain).
- A job's exception comes out of `stopTest`. Its finalizer runs first, and DML the job did before it threw stays.
- A batch runs one `execute`; more records than the batch size is the org's error.
- Scheduled jobs never run in a test. Anonymous Apex never runs its jobs.
- Mixed DML is tracked per job.
- Platform events reach their triggers at `Test.getEventBus().deliver()` and at `stopTest`, after the jobs. A trigger that throws `EventBus.RetryableException` has its work undone and gets its events again at the next of these.
- The flows of an event run at the same two points. Each flow is a subscriber of its own and starts with fresh statics, which the test then goes on with: what the test had put in a static is gone. It runs as the user who published the event, one batch for each, or as the default workflow user when its start says so. It counts in the limits of the test, at `stopTest` in those outside `startTest`. When an event ends in an unhandled fault, the whole batch is undone and runs again without that event, and the test hears nothing of it. An action in a new transaction ends the flow, as the org never runs the rest in a test (case events/Tst_EventFlow).

## A test that waits moves the clock

Apex has no sleep, so tests wait by reading the clock in a loop. After one test method has read it 10,000 times, each further read moves the clock one millisecond ahead. Everything reads this clock, `nowMs()` in the Apex model; never call `Date.now()` in the runtime or standard library. The clock is never set back. Scripts and previews use the machine's.

## A test that never ends is stopped

A method, or the `@TestSetup` of a class, that runs longer than `--timeout` is stopped by Napex. The default is 60 seconds of real time, as in the preview: far above what a test takes, so a slow machine does not change a result. It is a failure and not a Gap, so `--allow-gaps` does not excuse it, and the message says that no org has this limit. It is not a `System.LimitException`: no `catch` takes it and no `finally` runs.

The run looks at the clock itself, at loop turns, calls and flow steps. Ending a worker from outside was rejected: it loses the results of the class's other methods and the line the test was at, and a run on one thread has no worker. The cost is that one call into Napex that never returns is not stopped.

## `--covering` selects by name

`napex test --covering X` runs the test classes whose own source names X, in code or a string. Selecting by reachability was rejected: in NPSP the median class is reached by 366 of 396 test classes and named by 1. A trigger is covered by the tests that name its object.

The selection is partial and says so. Selecting nothing exits `1`. The classes are given and never read from git, because several agents may edit one checkout.

There is no watch mode: an agent needs a command that ends with an answer.

## A stop is the project's or Napex's

A test that stops before it can pass or fail counts by who can fix it. The kind its Gap was raised with decides, never the wording: `project-data` is a setup problem, and `platform` is a Gap. What the shipped standard schema lacks is Napex's, so only a name with `__` makes a missing describe the project's.

A package that is not loaded shows as compile errors in hundreds of test classes. They become one setup problem that names every package the code uses and the project does not load. Only names in code count, not those in comments or text.

The report prints failures while the run goes on. The live area is drawn only in a terminal, and what it showed is gone when the run ends, so a log holds the report alone.

What the reader must fix stands above the result, and Gaps and warnings below it. The result names passes before Gaps, and `✓` says that no test failed. A Gap still makes the exit code 1, which the Gaps heading says.

A run that finds its own classes leaves out those without test methods, such as test data factories. A class the caller named must have tests, since the caller expected some to run.

## The census is a report, not a verdict

A run stops a method at its first Gap, so fixing one only moves the stop. `--census` carries on with neutral values and ranks every Gap it meets. A method that ran past a Gap went on with assumed values, so it is never a pass, and the exit code is that of the same run without the flag. Missing project data is listed apart from the platform's Gaps, because the fix is on the project's side.

The collector belongs to one runtime and is passed to the places that go on past a Gap. There is no global and no environment variable.
