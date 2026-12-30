# Text, picklist and record type values are normalised on the trigger copy the way the org saves them

## Context

The org stores a value that differs from what the code assigned: trimmed text, picklist entries in their own case, and defaults from the record type.

## Decision

These rules are applied during the save, following the recorded cases, and the caller's record is left as it was.

## Consequences

Code that compares a stored value with the assigned one sees the org's form of it.

## In the code

- `packages/org/src/saving/order-of-execution/picklist-values.ts`, `canonicalPicklists`: Saves each picklist value in the case of its entry. A value the picklist does not list keeps the case a row of the object already holds it in, else the case written, trimmed.
- `packages/org/src/saving/order-of-execution/picklist-values.ts`, `canonicalMultiPicklists`: Saves a multi-select picklist's `;` list without its empty entries: the listed values first, in the picklist's order and case, then the others as written; a repeated value is kept, and a list with no entry is null (case dml/463). A value a before trigger assigns is saved the same way (case dml/478).
- `packages/org/src/saving/order-of-execution/record-type-defaults.ts`, `assignedTypes`: The ones the running user is assigned: an insert takes one of these, and leaving the record type empty is refused only when there is one (case dml/503).
- `packages/org/src/saving/order-of-execution/record-type-defaults.ts`, `fillRecordType`: A record of an object with record types is saved with a record type: the one its RecordTypeId names (`planned`: the one its save plan gives it), else the only one the running user is assigned, default or not (tests/Tst_GrantedRecordType), else the running user's default (the Admin profile of source marks one: case dml/343), which is put in `fields`. Without any it is Master: null, which marks no defaults. A RecordTypeId that names no active record type the schema lists, or a schema without the object's record types, gives undefined: it is not known, and is left to the checks.
- `packages/org/src/saving/order-of-execution/record-type-defaults.ts`, `fillMarkedDefaults`: A picklist the record leaves unset takes the value its record type marks default; one set to null stays null (case dml/271).
- `packages/org/src/saving/order-of-execution/record-type-defaults.ts`, `recordTypeRefusal`: The refusal of an insert whose RecordTypeId the running user cannot use, before any trigger runs: null on an object with a record type assigned to the user, Master, or a record type that is not assigned (cases dml/359, 360, 362, 503).
- `packages/org/src/saving/order-of-execution/text-trim.ts`, `trimText`: Trims the text fields of a trigger copy, before any automation sees it: a value of only spaces, or '', becomes null, on every object including custom settings and ContentVersion.Title. The describe's `string`, `textarea`, `email`, `phone` and `url` types are trimmed; an email is lowered too (case triggers/073). Other types keep their value. The caller's own record is not changed (case dml/251).
- `packages/org/src/saving/phases/system-validation.ts`, `givenRefusal`: A malformed email address is refused before any trigger or flow runs, after the Id refusals and before required fields, references, lengths and validation rules. A before trigger that would have fixed it never runs; one that writes a malformed address is refused afterwards (cases dml/914, 915).
