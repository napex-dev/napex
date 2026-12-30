# Flow reads and writes of record values follow the org, not Apex

## Context

Flows treat checkboxes, numbers, unqueried fields and $Record differently from Apex.

## Decision

An after-save flow works on a copy of the stored record, a before-save flow writes the record being saved, and a delete flow writes nothing. An unset checkbox reads false, a Number variable reads back as a Decimal with one decimal place when whole, and reading an unqueried field of a stored record faults.

## Consequences

Simplifying these to plain Apex value handling changes recorded outcomes.

## In the code

- `packages/flow/src/running/compiled.ts`, `Frame.recordIsCopy`: Whether `$Record` is the flow's own copy of the stored record (an after-save flow): writes to it save nothing until an Update Records of `$Record`.
- `packages/flow/src/elements/records/record-lookup.ts`, `requestOf.fields`: A record stored into a variable the flow named, with no queriedFields, holds its Id only: reading another field faults in the org (case dml/232, 233).
- `packages/flow/src/running/record-run.ts`, `runRecordFlows.copy`: An after-save flow holds a copy of the stored record: its assignments to `$Record` are its own until an Update Records saves them (case dml/258). A flow for a delete may not write.
- `packages/flow/src/elements/records/record-update-triggering.ts`, `compileTriggeringUpdate.run`: A before-save flow has no save of its own: the fields are set on the record about to be saved (case dml/255).
- `packages/flow/src/elements/records/record-update-triggering.ts`, `compileTriggeringUpdate.run`: With no fields assigned the element saves `$Record` as the flow holds it: the writable fields of its copy, with the flow's own assignments to it (case dml/258).
- `packages/flow/src/resources/references.ts`, `flowFieldValue`: A field of a record as a flow reads it: a checkbox is never null, an unset one reads false (case triggers/049).
- `packages/flow/src/resources/references.ts`, `flowFieldValue.key`: On a record a Get Records stored, a field it did not select faults the interview (case dml/240).
- `packages/flow/src/resources/references.ts`, `compileWrite`: A Number or Currency variable holds a Decimal, whatever Apex number is assigned to it (an invocable's Integer output reads back as 3.0, cases core/037, 039); its scale is told in record 0119.
- `packages/flow/src/elements/assignment.ts`, `ownCopy`: A record variable given `$Record` or another record holds a copy: a later write to either leaves the other as it is, and the two are never `===` (cases dml/1222, 1223).
