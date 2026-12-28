# Record-triggered flows run in system mode, and a save nested in another of the same record runs no after-save flow

## Context

A flow's own update or a trigger's update can save the same record again within one statement.

## Decision

A save nested in another save of the same record runs no after-save flow; nothing is remembered once a save ends, so there is nothing for a refused DML or a rollback to take back. Before-save and before-delete flows write to the trigger copy, so the before triggers see what they wrote.

## Consequences

A new attempt runs the flows again, and another statement in the same transaction starts afresh.

## In the code

- `packages/org/src/saving/order-of-execution/flow-recursion.ts`, `savedByAnOuterSave`: The records whose saves are under way around this one. A save nested in one of them runs none of the record's after-save flows, not even those of another event: a flow that updates its own record does not start them again (cases dml/190, 197), and an update inside an insert's after trigger does not run the update flows (dml/547). Saves that come one after another in one trigger each run them (dml/546). Another statement of the transaction starts afresh (dml/196).
- `packages/org/src/saving/order-of-execution/flow-recursion.ts`, `whileSaving`: A save attempt holds its rows while its plan runs, so an attempt that is rolled back holds nothing when the next one runs (case dml/195). The records a nested save stored are noted on the outer saves as `resaved`.
- `packages/org/src/saving/phases/record-flows.ts`, `flowsOf`: The active flows of the phase that run on the kind of save the rows have, in the order they run. The rows of an attempt all have one kind: `groupsOf` (partition.ts) splits a call's rows by kind and object (an upsert's rows into inserts and updates), and each group is its own attempt, so the first row's kind is every row's.
- `packages/org/src/saving/phases/record-flows.ts`, `beforeSaveFlows`: Before-save flows run before the before triggers, on the trigger copies: what they write to `$Record` is what is saved, and costs no DML statement. A save without a Flow runner (a run given no flows) stops with a Gap. An object without such a flow, and a kind of save no flow runs on, do nothing. Before-delete flows run here too, on the row being deleted.
- `packages/org/src/saving/phases/record-flows.ts`, `beforeSaveFlows`: `$Record.Owner:User.Email` reads the owner of a new record (case triggers/053).
- `packages/org/src/saving/phases/record-flows.ts`, `beforeSaveFlows.opened`: A before-delete flow may write to `$Record`, and the before-delete triggers see what it wrote in Trigger.old (case triggers/044): the read-only copy opens for the flows.
- `packages/org/src/saving/phases/record-flows.ts`, `beforeSaveFlows.failures`: A record-triggered flow runs in system mode: it checks none of the running user's permissions (docs/explanation/design/access.md).
- `packages/org/src/saving/phases/record-flows.ts`, `afterSaveFlows`: After-save flows run after the after triggers, on the rows as stored (read-only `$Record`; `$Record__Prior` is the row before an update). Their DML is a save of its own, through the one save entry. A save without a Flow runner stops with a Gap.
- `packages/org/src/saving/phases/record-flows.ts`, `storedNow`: A record a nested save stored again is read anew, so the outer save's after-save flows see what that save wrote (cases dml/197, 545). Any other row is read as after triggers saw it: a parent save's row carries roll-up values the store does not hold (dml/238).
