# Every save goes through one entry that checks the call once and saves rows in undoable attempts

## Context

The org counts DML, refuses some calls and orders rows in ways a caller cannot see, and a failed row undoes work already done.

## Decision

One save function takes the verb, rows and terms, checks the call once, cuts the rows into batches of 200 of one object, groups a batch by kind, and runs each group as an attempt that may be rolled back and repeated without the failed rows. One clock serves the whole operation.

## Consequences

Rows refused by system validation do not undo the attempt. Under all or none the whole call is undone, including the Ids of new records.

## In the code

- `packages/org/src/saving/phases/flow-failures.ts`, `failRows`: Gives each failed row the errors the flows gave: the attempt is undone for it, so all or none throws and a partial save goes on without the row. `rows` are the rows the flows ran for, in the order of `RecordFlowRun.rows`.
- `packages/org/src/saving/order-of-execution/save.ts`, `save`: Saves rows as the org does and returns one result per row. Every object runs the standard plan: this is the one place a save plan per object is chosen later (docs/explanation/design/saves.md). Under all or none a failed row throws the DmlException and nothing is saved (cases dml/011, 014). Each batch of an upsert saves its new rows as inserts first, then its existing rows as updates, each with its own trigger events (case triggers/016).
- `packages/org/src/saving/order-of-execution/save.ts`, `save`: The save is one level deeper than the one running before anything is counted: past the trigger depth it is a Gap, not a DML statement.
- `packages/org/src/saving/order-of-execution/save.ts`, `save.now`: One clock for the whole operation, so every row gets the same timestamp.
- `packages/org/src/saving/order-of-execution/save.ts`, `save`: All or none runs every batch and every group, undoes them all when a row failed, and lists the failed rows of each (cases dml/1236, 1244). The records have no Id then, also those an upsert matched (cases triggers/057, dml/1244).
- `packages/org/src/saving/order-of-execution/once-per-call.ts`, `checkCall`: What the org checks once for a call, before any row is saved: the call counts as one DML statement of its rows, a list must not hold the same record twice on insert or upsert, nor two records of one Id on update, or on a delete but of a `List<SObject>` (`refusedCall`, case dates/135), a delete takes only rows with an Id, and setup and data objects do not mix. Returns the results of a call that a mixed DML refuses without all or none; throws for the rest.
- `packages/org/src/saving/order-of-execution/once-per-call.ts`, `checkCall`: A publish of events that publish immediately counts apart from DML (case tests/Tst_PublishImmediateCount).
- `packages/org/src/saving/order-of-execution/once-per-call.ts`, `checkCall`: A DML with no rows is not DML to a callout; a failed one is (case tests/Tst_HttpDml). Publishing an event is no work a callout waits for.
- `packages/org/src/saving/order-of-execution/once-per-call.ts`, `checkCall.mixed`: A record that already carries an error is saved as any other: the save does not read it (case dml/467).
- `packages/org/src/saving/order-of-execution/once-per-call.ts`, `nested`: Runs a save one level deeper than the save that is running (a trigger's own DML saves from inside it). The trigger depth is limited where triggers run (fire.ts), not here.
- `packages/org/src/saving/phases/parent-phase.ts`, `parentSave`: The rows are stored and their after triggers ran: now the parents their change touches are saved (case dml/150), also when other rows of the attempt failed (case dml/151). The parent save runs through the attempt, internally: no caller passes the baseline.
- `packages/org/src/saving/order-of-execution/partition.ts`, `kindsOf`: The kind of each row's save: the verb's, except an upsert row is an update when it has an Id or the match field found one, and an insert otherwise. A row the match field refused has no kind: it saves nothing.
- `packages/org/src/saving/order-of-execution/partition.ts`, `MAX_CHUNKS`: The most batches a list of several objects may hold (cases dml/334, 1243).
- `packages/org/src/saving/order-of-execution/partition.ts`, `batchesOf`: The rows saved together, in list order: a run of one object, cut at 200 (cases dml/334, 1233, 1235, triggers/057). A delete of one object is cut only for a `List<SObject>` by its runtime type (cases dml/1242, 1247). An undelete has one batch for each object, in the order the list names them: the org's own order is not explained.
- `packages/org/src/saving/order-of-execution/partition.ts`, `groupsOf`: The groups of a batch, in save order: its inserts, then its updates (case dml/1234).
- `packages/org/src/saving/order-of-execution/rows.ts`, `idOf`: A row's Id: an event has no Id field, its Id is the key the event bus gave it when it was published.
- `packages/org/src/saving/order-of-execution/rows.ts`, `savedFields`: The fields a row is stored with: its own, its Id, and what the org fills in its own way. The system fields (system-fields.ts) are the store's, applied when it stores them.
- `packages/org/src/saving/order-of-execution/rows.ts`, `savedFields.nameField`: A custom object's text Name left null is saved as the record's 15-character Id (cases sobjects/121, uiapi/030); `==` against the Id still holds.
- `packages/org/src/saving/order-of-execution/rows.ts`, `DeriveContext.set`: The lowercase names of the fields the saved record itself sets: the rest of `fields` is what the row held before.
- `packages/org/src/saving/phases/system-validation.ts`, `refusalOf`: An event the code holds a key of was published: only EventBus.publish publishes it again (cases events/001, 010).
- `packages/org/src/saving/phases/system-validation.ts`, `refusalOf`: A delete of a record that never was fails as an update of one does (case dml/468).
- `packages/org/src/saving/phases/system-validation.ts`, `masterRefusal`: An update may name a detail's master only as it is, unless the master-detail is reparentable (case dml/504).
- `packages/org/src/saving/phases/system-validation.ts`, `undeleteRefusal`: A record emptied from the bin is no longer in it (case dml/303).
- `packages/org/src/saving/phases/copies.ts`, `makeCopies.idSlot`: An upsert matched by an external Id updates the stored row though the record's own Id is null: the trigger sees the stored row's Id.
- `packages/org/src/saving/order-of-execution/types.ts`, `RowError.chain`: Set on the refusals of a chain of nested triggers that the trigger depth ended (case triggers/023): see `TriggerChain`. The DmlException carries it.
- `packages/org/src/saving/order-of-execution/types.ts`, `RowResult`: The result of one row, as plain data: the native class that called the save builds its result class from it.
- `packages/org/src/saving/order-of-execution/types.ts`, `RowResult.success`: Whether the row succeeded when that is not "no errors": a published event's result carries OPERATION_ENQUEUED.
- `packages/org/src/saving/order-of-execution/types.ts`, `RowResult.errorsAbsent`: A result read from JSON that had no `errors`: getErrors() is then null (case dml/243).
- `packages/org/src/saving/order-of-execution/types.ts`, `SaveOptions`: What a call passes besides its rows: the DMLOptions a save check reads (case dml/149). Options of one call never reach the next.
- `packages/org/src/saving/order-of-execution/types.ts`, `SaveTerms.options`: The DMLOptions of the call. A save a trigger makes is a call of its own and has none.
- `packages/org/src/saving/order-of-execution/types.ts`, `AttemptRow.filled`: The fields a plan phase filled before the before triggers (by lowercase name): the trigger copy gets them, the caller's record does not.
- `packages/org/src/saving/order-of-execution/types.ts`, `AttemptRow.reserved`: The Id a new row is stored under when a unique check had to name it before the write (duplicate-rules phase).
- `packages/org/src/saving/order-of-execution/types.ts`, `Attempt`: The save attempt the phases work on: a try at saving rows of one object and one kind, which the module may undo and repeat.
- `packages/org/src/saving/order-of-execution/types.ts`, `Attempt.refused`: The rows the platform refused before anything ran: their errors do not undo the attempt.
- `packages/org/src/saving/order-of-execution/types.ts`, `Attempt.checked`: The rows that entered the save checks, in order: set by the custom validation phase for the duplicate rule phase.
- `packages/org/src/saving/order-of-execution/types.ts`, `Attempt.abandoned`: Set when the attempt is given up here: nothing after this phase runs, and it is tried again without the failed rows (a restricted delete, case dml/475).
- `packages/org/src/saving/order-of-execution/types.ts`, `Attempt.priorFields`: The fields a record had before the save a workflow field update runs in, by Id: what Trigger.old shows in every re-fire of the update triggers (order-of-execution/refire.ts).
- `packages/org/src/saving/phases/unbuilt.ts`, `commit`: Commit is the save's end: the store holds the attempt's writes already, and a rollback undoes them.
- `packages/org/src/saving/order-of-execution/upsert-match.ts`, `matchRows`: Matches each row without an Id to the stored row its key names, so that the save updates that row; a row with no match is inserted. A row of another object than the key's is not matched. Nothing is written to the caller's records here. The refusals are the org's (cases dml/132): a key twice in the batch (case dml/1238), no key and no Id, and an Id with a key that matches no row.
- `packages/org/src/saving/order-of-execution/upsert-match.ts`, `matchRows.k`: An auto number key is never found on the record, whether or not it holds a value (case dml/377).
- `packages/org/src/saving/order-of-execution/upsert-match.ts`, `matchRows`: A row without a key is refused, whether or not it has an Id: the Id does not match (case dml/308).
- `packages/org/src/saving/order-of-execution/upsert-match.ts`, `matchRows`: The key names another row, or none: the org takes the row for an insert, which an Id spoils.
- `packages/org/src/saving/phases/write.ts`, `publish`: The event bus is the write adapter of an `__e` object: its rows are queued for delivery and never reach the org store. A row's Id is its place in the call.
- `packages/org/src/saving/phases/write.ts`, `write`: Stores the rows the save checks left. A row a check failed is not stored: its error is on the attempt, and a failed row undoes the attempt, which the save then repeats without it (cases triggers/007, 008).
