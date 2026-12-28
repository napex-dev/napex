# A new record gets the same defaults from newSObject as from an insert, filled before flows and triggers

## Context

A field default may read the record type, and the org distinguishes the record type asked for, the running user's default and an unknown one.

## Decision

The record type is settled first, then field defaults, with record type picklist defaults last. Only the trigger copy is filled on insert, once per row, and newSObject also carries describe defaults, plan defaults, zero roll-ups and formulas.

## Consequences

Reordering the steps, or treating a null record type and an undefined one alike, changes which values a record holds.

## In the code

- `packages/apex/classes/src/schema/new-sobject.ts`, `newOfType.chosen`: The record type asked for, and no other: not the running user's default, which the insert gives (case dml/361).
- `packages/apex/classes/src/schema/new-sobject.ts`, `newOfType.idField`: The one-argument form names the record itself: an Id of this type (cases sobjects/112, types/039).
- `packages/apex/classes/src/schema/new-sobject.ts`, `newOfType`: Master is no record type to ask for on an object that has others (case dml/361).
- `packages/apex/classes/src/schema/new-sobject.ts`, `newOfType`: An inactive one is not recorded: a default that reads it is a Gap, as on an insert (Gap `the default value of <object>.<field>: $RecordType`).
- `packages/apex/classes/src/schema/new-sobject.ts`, `loadFieldDefaults`: What the object's plan fills on a saved record, a new record holds too (case sobjects/114).
- `packages/apex/classes/src/schema/new-sobject.ts`, `loadFieldDefaults`: A new record has no children: its COUNT and SUM roll-ups read 0, and its formulas are computed (case sobjects/111).
- `packages/org/src/saving/new-record-defaults.ts`, `defaultOf`: A field's declared default: a literal value, or a default formula (`'standard'`, `5`, `Today() + 7`, `$RecordType.Name`). A formula that gives nothing leaves the field unset (case dml/361).
- `packages/org/src/saving/new-record-defaults.ts`, `defaultOf`: Where the field declares nothing, the store gives what the describe alone does: a checkbox is false, the owner is the running user (case sobjects/111: an Account has IsDeleted and OwnerId).
- `packages/org/src/saving/order-of-execution/default-fields.ts`, `fillInsertDefaults`: The trigger copy of each inserted row takes the defaults of the fields it leaves out (a picklist's, a literal text or number, a formula such as `Today()`, a checkbox's false) and the running user as owner. The caller's record keeps its null; a checkbox set to null stays null until the flows and triggers are done (case triggers/049). The record type comes first, as a default may read `$RecordType`, and the picklist values it marks as default last: a field's own default wins (case dml/359). A row is filled once, by whichever phase comes first. A trigger that changes the record type does not move the defaults (case dml/362).
