# The interviews of one save advance together, and a batch element does its work once for all of them

## Context

The org counts and saves the work of a flow element per save, not per record.

## Decision

The scheduler runs each interview until it ends or waits, then performs each batch once. A DML element saves all waiting rows in one statement and writes only the fields the flow set.

## Consequences

Running interviews one at a time changes query and DML counts and trigger order.

## In the code

- `packages/flow/src/elements/action-call.ts`, `compileActionCall`: An Apex action of `actionType` apex. The interviews of one save that reach it together call the method once with all their inputs (#118). An exception of the method is a fault of every interview of the call: each goes down the fault connector or fails.
- `packages/flow/src/running/compiled.ts`, `Batch`: Work that interviews reaching the same element together do once for all of them (Get, Create, Update and Delete Records, an Apex action). The element that owns it returns a Wait; the scheduler gathers the interviews waiting on it.
- `packages/flow/src/running/dml-batch.ts`, `dmlBatch`: The batch of a DML element: the rows of all waiting interviews saved as one statement. A failed save is the element's fault (fault.ts); `doing` is what the flow tried (`create records`), undefined where the failure text is unrecorded, which raises a gap. `settled` runs for all of them once the statement is done, and a failed one has its `fault` (Gap `a failed save: <code>`).
- `packages/flow/src/running/dml-batch.ts`, `compileVariableDml.run`: Update Records of no record saves nothing and the flow goes on (case dml/242); Delete Records of none is unrecorded (Gap `Delete Records of no record`).
- `packages/flow/src/running/fault.ts`, `faulting`: Runs the DML of a batch element for its interviews: `work` saves the rows of the interviews it is given as one statement. An interview whose rows failed has the element's fault (that row's own code and message); the interviews whose rows did not fail are saved by a statement of their own, and go on (cases dml/234, 235). Other errors pass through. `doing` is what the flow tried (`create records`); a verb whose failure text is not recorded passes undefined and raises a gap (Gap `a failed save: <code>`).
- `packages/flow/src/running/fault.ts`, `faulting`: A failure no interview owns (a row the statement added) faults them all, as the first failed row says.
- `packages/flow/src/elements/records/record-lookup.ts`, `compileRecordLookup`: Filters joined by `and`, `or` or a custom logic (case dml/260), one sort field (nulls first, as SOQL does, case dml/233), the first record or all of them. The output goes to the variable named by `outputReference` or, with `storeOutputAutomatically`, to the variable named like the element. The interviews of one save that reach it together are counted as one query (cases dml/200, 201); each still gets the rows of its own filters.
- `packages/flow/src/elements/records/record-update-filtered.ts`, `compileFilteredUpdate`: Queries `object` by the filters (the values read when the interview gets here, the Id of each match only) and updates every match by the assigned fields alone, as a record of its own with the Id and those fields. No match updates nothing. The interviews that reach the element together query as one counted query and update all their matches in one DML statement. A fault connector, an operator or a filter logic that is not built raise their gap when the element runs; what the org says when this save fails is unrecorded (Gap `a failed save: <code>`).
- `packages/flow/src/elements/records/record-update-filtered.ts`, `updateOf`: The record the save updates for one match: its Id and the assigned fields, so the save stores what the flow set and nothing else.
- `packages/flow/src/elements/records/record-update-triggering.ts`, `compileTriggeringUpdate`: Updates the triggering record by the assigned fields only: a record of its own with the Id and those fields, so the save stores what the flow set and nothing else. The interviews that reach it together update in one DML statement. The save is a new one: its before-save flows, triggers and checks run, its after-save flows do not (the order of execution's recursion rule).
- `packages/flow/src/running/scheduler.ts`, `advance`: Runs every interview to its end. Each interview runs element by element until it ends or waits at a batch element; then the waiting ones are grouped by batch, each batch is performed once for all of its interviews, and they go on. The rounds repeat until none is left, so interviews of one DML are always at the same element when a batch runs. An interview whose batch work faulted goes on at the element's fault connector with `$Flow.FaultMessage` set; with no connector it ends and is returned as a failure (the others carry on).
