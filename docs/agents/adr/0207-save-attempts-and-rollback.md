# A save runs as attempts that are rolled back and repeated without the failed rows

## Context

The org rolls back a save in which a row fails and, unless the call is all or none, runs it again with the remaining rows, so triggers run again.

## Decision

Order of execution works on trigger copies and holds three store marks: the start of the call, the start of the attempt and, for a parent save, the store before the child's DML. Checks run on the record the before triggers left, in the order the org runs them.

## Consequences

A phase that writes to the caller's record, or skips the repeat after a failed row, changes what Apex observes. A new check has to be placed in the phase where the org reports it.

## In the code

- `packages/org/src/saving/phases/after-triggers.ts`, `afterTriggers`: After triggers see the records as saved, read-only. A row an after trigger refuses undoes the attempt (case triggers/008).
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveAttempts`: Saves rows of one kind, filling in their results. When a row fails, the org rolls the attempt back and, if not all or none, tries again with the rows that did not fail: triggers run again (cases triggers/007, 008). A row the platform refuses before any trigger runs does not undo the attempt. All or none throws, with the run as it was at `callStart`. Two undo points are in play: `callStart` is before the whole call, over every group of rows (all or none goes back to it, so groups already saved are undone with their jobs: case tests/Tst_RefusedListJobs), and `attemptPoint` is the attempt's own, taken again for the next attempt. A save with no `link.call` (a parent save, a created record, a workflow field update) is a call of its own. `link.parentBaseline` is set for a parent save: the records before the child's DML, read but never gone back to.
- `packages/org/src/records/run/org-run.ts`, `KINDS`: The list is closed: every kind of state says whether a refusal or a rollback takes it back. Jobs and aborts go before the records; the savepoints a refusal drops are those set since the point (case tests/Tst_SavepointOfRefused).
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveAttempts.fail`: A failed insert has no Id; a failed update, delete or undelete reports the Id of the record it was for (cases json/033, dml/265).
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveAttempts.saved`: The caller's record gets its Id after the save: a new row's, or the stored row an upsert matched.
- `packages/org/src/saving/order-of-execution/attempts.ts`, `parentErrors`: Saves the parents a child's DML touched (parent-save.ts): an update of each with no fields of its own, as a save attempt that is not all or none, so a parent that is refused leaves the others saved. `baseline` is the store before the child's DML: what the parents' roll-ups were. Internal to the module and to an undelete (#67).
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveParents.rows`: The fields the platform keeps as roll-ups of this child (Opportunity.Amount) go on the parent's update, so its triggers and checks see them.
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveParents`: A parent save is a save one level deeper: its triggers run inside it (docs/explanation/design/saves.md, story 18).
- `packages/org/src/saving/phases/before-triggers.ts`, `beforeTriggers`: Triggers see copies: changes in a before trigger are saved but the caller's record does not get them (case triggers/003). They see roll-up values: those of a parent save as they were before the child's DML and as they are now (case dml/150). A trigger's uncaught exception fails every row of the event. An object with no trigger runs nothing here.
- `packages/org/src/saving/phases/before-triggers.ts`, `beforeTriggers`: There is no before undelete event: the row only has the fields it comes back with, for the unique check.
- `packages/org/src/saving/order-of-execution/refusal.ts`, `failRow`: Fails a row of the attempt in a save check phase: a parent save's baseline keeps the roll-up values the row would have changed.
- `packages/org/src/saving/phases/custom-validation.ts`, `customValidation`: The checks run on the record the before triggers left (case triggers/014). A row whose trigger added an error reports that and nothing else. Failed rows are left on the attempt: a failed row undoes the attempt, which the save then repeats without it (cases triggers/007, 008).
- `packages/org/src/saving/phases/custom-validation.ts`, `customValidation`: An undelete runs no validation rule and no required check (case dml/155).
- `packages/org/src/saving/phases/custom-validation.ts`, `customValidation.held`: A delete a related record forbids is refused here, after the before delete triggers (case dml/475).
- `packages/org/src/saving/phases/custom-validation.ts`, `customValidation.errors`: Lookup filters are checked only on a row the rules and the fields pass (case dml/543).
- `packages/org/src/saving/phases/duplicate-phase.ts`, `duplicateRules`: A row sees the rows this attempt stores before it, though the write stores them after the checks (case dml/139): the rows that passed ahead of it are pending, as they will be stored. The rows still to come are `later`: a unique value one of them gives up is free (case dml/147). A refused row whose value an earlier row took is not recorded: a Gap (Gap `a refused row whose unique value an earlier row of the call took`).
- `packages/org/src/saving/phases/duplicate-phase.ts`, `duplicateRules`: An undelete meets only the unique fields: a value another record took meanwhile (case dml/147).
- `packages/org/src/saving/order-of-execution/field-history.ts`, `HELD`: The object name the store holds every held row under, which no query can write: a savepoint, a failed row and a failed call undo them as any record.
- `packages/org/src/saving/order-of-execution/field-history.ts`, `holdHistory`: Called after a row is stored, with what it held before (nothing for an insert). The caller asks only for an object with tracked fields, so any other costs one property read.
- `packages/org/src/saving/order-of-execution/field-history.ts`, `addRow`: The history's own fields stamp the row with the user and clock of the change; its object's name travels in the row.
- `packages/org/src/saving/order-of-execution/field-history.ts`, `labelOf`: A custom field is named by its API name, an Account's name `TextName` (case dml/560). The name of another standard object, a standard lookup, an unrecorded DataType and a field the running user may not edit are held as values whose read raises the Gap `field history of <object>.<field>`, so the save itself goes through.
- `packages/org/src/saving/order-of-execution/field-history.ts`, `same`: A String compares by case: a change of case alone is a change.
- `packages/org/src/saving/order-of-execution/field-history.ts`, `keepsNoValues`: Long text and multi-select picklists: the change is tracked, the values are not.
- `packages/org/src/saving/order-of-execution/field-history.ts`, `historyEvent`: A record a conversion makes has `accountCreatedFromLead` or `contactCreatedFromLead` in place of `created`; the lead gets `leadConverted` and a merge's master `accountMerged` and the like, its OldValue the duplicates' names (case dml/560). Any other event is the Gap `the field history of <object>: <event>`.
- `packages/org/src/saving/merge.ts`, `handOver`: A duplicate's history stays with it and is deleted with it, unlike its other children (case dml/560).
- `packages/org/src/saving/order-of-execution/delete-relations.ts`, `KEPT`: RelatedId is a Group's role or user. A user is never deleted, and a role takes its groups with it (case sobjects/104), so none is left pointing at nothing.
- `packages/org/src/saving/lead-conversion/converted-records.ts`, `closeDateOf`: The CloseDate of a converted opportunity is recorded only in December, where the end of the month, the quarter and a January fiscal year are one day (issue #68). Elsewhere it is held as a value whose read raises a Gap, so the conversion itself works.
- `packages/org/src/querying/ordering/order.ts`, `picklistKey`: A history object's Field does not sort alphabetically in the org (custom fields, then Name, then created), and no rule for it is recorded, so ordering by it is a Gap.
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveAttempts.throwFailed`: An all-or-none statement reports every refused row, in row order: a row refused before the triggers (an Id on an insert, a missing Id, a deleted record, a malformed address) does not keep the others from their triggers and checks (cases dml/917, 918).
- `packages/org/src/saving/phases/system-validation.ts`, `systemValidation`: A flow's statement (`refusalStops`) with a row refused before the triggers runs none: the flow takes the refused interviews out and saves the rest, so each trigger runs once for them, as in the org (case dml/1017). Apex's all-or-none statement runs them for the other rows (cases dml/917, 918).
