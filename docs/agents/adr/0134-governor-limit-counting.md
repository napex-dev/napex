# Limits count what the org was recorded to count, per limit context

## Context

What counts as a statement, row or query is not obvious and was established by recordings.

## Decision

Counts are kept for the method, for Test.startTest and for each async job, with queries counted after they run. Going further past a limit than recorded is a Gap, and CPU time reports 0. The heap is approximated ([0252](0252-approximated-heap.md)).

## Consequences

Moving a count before the operation, or counting inside an engine used by another, changes which tests hit a limit. Cursor counts are the exception to this decision and have their own issue.

## In the code

- `packages/org/src/records/run/limits.ts`:

  ```text
  Governor limits for DML and SOQL (cases limits/*, triggers/019, tests/Tst_Limits): the counts
  Limits.get* report, and the LimitException that follows the limit. Counts are kept per limit
  context: the method's, then Test.startTest's, and a fresh one for each async job.

  What the org counts (recorded):
   - A DML statement is 1 statement and one row per record in the list, however it ends: a failed
     row, an all-or-none failure, a null Id or the same record twice still count. An empty list does
     not, nor does a null record. A trigger's DML counts in the same context. Cascaded deletes do not.
   - Database.setSavepoint and Database.rollback are a DML statement each, with no rows.
   - A query is 1, counted once it has run: one the org refuses (bad field or object) is not. Rows are
     the records returned, a child subquery's included; COUNT() is always 1 row; an aggregate query is
     its result rows (groups); parent fields add none. Database.query and countQuery count the same.
     A for loop over a query counts its rows batch by batch, and no child rows that are at hand (0254).
   - A query locator (Database.getQueryLocator, with a string or a [SELECT] list) is 1 query, counted once it has
     run, but no query rows: its rows are Limits.getQueryLocatorRows instead (0 for an empty result), added up
     in the context like the other counts (case limits/012, tests/Tst_LimitsMore).
   - Limits.getLimitAggregateQueries is 300, and 600 in an async job (the query limit's 100 and 200 doubled);
     getLimitQueryLocatorRows is 10000 in both. Neither changes after a query (case limits/011).
   - The 151st DML statement, the 10001st DML row and the 101st query are an uncatchable
     System.LimitException. Anything past that, in an async job, or over the query row limit
     is not recorded and is a NotImplementedError (Gaps `going over the <limit> limit`, `going over the query rows limit`).
   - A SOSL search (inline or Search.query) is 1 SOSL query and no SOQL query. A @future call is 1 future call and 1 async
     call, a Queueable job 1 async call, counted in the context that enqueues it (a job's own start at 0). An aggregate
     query of any shape leaves Limits.getAggregateQueries at 0 (case limits/016). Anything past these limits is not
     recorded and is a NotImplementedError (Gap `going over the <limit> limit`).
   - The limits (cases limits/015, tests/Tst_LimitsAsync): SOSL 20, future calls 50, mobile push 10, cursors 50 with 50,000,000
     rows and 100 fetch calls, pagination cursors 50 with 100,000 rows; async calls 200, and 51 in an async job; CPU 10,000 ms
     and heap 10,000,000 bytes, 60,000 ms and 25,000,000 in an async job.
   - CPU time is a machine value (docs/explanation/design/principles.md): Limits.getCpuTime reports 0. So does getHeapSize under `--heap off`.
   - Limits.getDatabaseTime and getLimitDatabaseTime are 0 in the org too, before and after DML and a query (cases limits/019,
     limits/020, tests/Tst_LimitsDatabaseTime).
  ```
- `packages/org/src/records/run/run-state.ts`, `Counts.sync`: A job with the limits of a synchronous transaction: a scheduled one (case tests/Tst_ScheduleMore context), and a delivery of platform events to their triggers (case tests/Tst_SvEventLimits).
- `packages/org/src/records/run/limit-context.ts`, `CONTEXTS`: Every kind of work counts its email, Queueables and callouts afresh; an event delivery refuses callouts as a trigger does, and what its subscriber writes stays uncommitted work for the test, also when the delivery is retried or fails (cases tests/Tst_FutureLimits, tests/Tst_JobCounts, tests/Tst_JobCarry).
- `packages/org/src/records/run/limit-context.ts`, `inBatchTransaction`: A batch's start, execute and finish are each a transaction: every count starts afresh, neither DML nor a savepoint stays pending for a callout, a setup write is not mixed DML, and finish may enqueue one Queueable (cases tests/Tst_JobCarry, tests/Tst_JobCarryMore, tests/Tst_JobCounts batchTransactions).
- `packages/org/src/records/run/limit-context.ts`, `limitWhenRefused`: The callout limit is 0 in a Queueable or batch without Database.AllowsCallouts, and 100 in a future or a scheduled job that may not call out either (case tests/Tst_JobCalloutLimits).
- `packages/org/src/records/run/limit-context.ts`, `inFinalizerContext`: A finalizer counts everything afresh and may call out after any Queueable, but its job's DML still counts as uncommitted, even DML of a failed job (cases tests/Tst_JobCarry, tests/Tst_JobCalloutLimits).
- `packages/org/src/records/run/run-state.ts`, `LimitState.lastResult`: The result of the query that ran last: a \[SELECT\] list that Database.getQueryLocator takes is that result.
- `packages/org/src/records/run/limits.ts`, `maximumOf`: A finalizer and a batch transaction read an async-call limit of 1, and a future-call limit of 1 and 0 (case tests/Tst_JobCarry). The org still takes a second async call there, a Queueable, future, batch or schedule, and reads 2 of 1; a third is a Gap (case tests/Tst_SecondAsyncCall). A finalizer's second future call is a LimitException, also for a call that is then never run (case tests/Tst_FutureFromJobs).
- `packages/org/src/records/run/limits.ts`, `countPublishImmediate`: A publish of events that publish immediately: one publish DML, and no DML statement or row. An empty list is not a publish.
- `packages/org/src/querying/soql/query.ts`, `selectsLongText`: A query of a custom metadata type adds its rows but is no SOQL query, unless its own SELECT names a long text area field: one read through a relationship or in a child subquery does not count. A flow's Get Records counts either way, so only the query engine leaves a query out (cases limits/021-023).
- `packages/org/src/records/run/limits.ts`, `moveToLocator`: Rows a query locator holds: counted as locator rows, in place of the query rows the query just added.
- `packages/apex/classes/src/system/limits-class.ts`, `defineLimits`, `getCpuTime`: A machine value (docs/explanation/design/principles.md): only the org's hardware counts it.
- `packages/org/src/records/run/limits.ts`, `machineValue`: A loop that waits for the value to grow never ends here, and would take its whole test class down with it. The reads are counted, and too many are a Gap.
- `packages/org/src/saving/platform-events/event-bus.ts`, `deliverBeforeFlows`: The flows of an event open no limit context: unlike a trigger's delivery, they go on counting what the publisher counted, and their writes stay pending for its callouts (case events/Tst_EventFlowLimits).
