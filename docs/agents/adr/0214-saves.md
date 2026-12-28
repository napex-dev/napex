# Saves, triggers and DML statements follow the org's order and entry points

## Context

DML statements, Database methods, triggers and flows share one save path.

## Decision

Every DML statement goes through one static, all or none. Triggers run in load order, each on a call stack of its own, and records and fields refuse changes where the org refuses them.

## Consequences

A save that an active flow runs on stops with a Gap when the runtime was given no flows. A save attempt runs its after triggers before it is rolled back.

## In the code

- `packages/apex/interpreter/src/index.ts`, `Runtime.loadTrigger`: Loads a trigger from .trigger source. Throws ApexSyntaxError on parse errors. Triggers run in the order loaded; one of the same name replaces it.
- `packages/apex/interpreter/src/index.ts`, `RuntimeOptions.flows`: The project's active flows by lowercase API name; the order of execution runs them on a save. Without them a save an active flow runs on stops with a Gap.
- `packages/apex/interpreter/src/compile/compile-new.ts`, `onSObject.setters.writeable`: A test may build a change event with its header; elsewhere it is unrecorded (case tests/Tst_ChangeEventHeader) (Gap `field '<name>' on <object>, which the schema does not list as writeable`).
- `packages/apex/interpreter/src/host/context.ts`, `runTrigger`: Runs one trigger, on a call stack of its own: the org's stack trace of a trigger's exception starts at the trigger (case triggers/009). Its uncaught exception is returned for the DML to report; LimitException and AssertException are not caught, as nothing catches them.
- `packages/apex/interpreter/src/database/dml-statements.ts`, `dml`: A DML statement hands its records, and an upsert's field as written, to the one static every statement saves through (docs/explanation/design/data.md). `others`: the records a merge merges.
- `packages/apex/interpreter/src/database/dml-statements.ts`, `merge`: `merge master duplicates;` (case dml/304): Database.merge, all or none. The statement's records and the call's are the same arguments.
- `packages/apex/interpreter/src/database/dml-statements.ts`, `fieldToken.element`: A bare field (`upsert rows Ext__c;`) belongs to the object of the records (case dml/330).
- `packages/apex/interpreter/src/database/dml-statements.ts`, `runStatement`: One DML statement, all or none, through the one `$statement` static: \[verb, records\] and for an upsert the field token.
- `packages/apex/interpreter/src/calls/places.ts`, `writeField`: A change event's header cannot be assigned after construction (case tests/Tst_ChangeEventHeader). A field only an insert may set refuses a change on a record a query returned, or one with an Id (cases dml/128, tests/Tst_Reparent).
- `packages/apex/interpreter/src/calls/places.ts`, `sobjectPlace`: Before publishing the event reads null; once it has its key, reading throws as writing does (cases events/006, 007).
- `packages/org/src/saving/parents/parent-save.test.ts`: An undelete saves the parents of all its rows together, as an insert does: a parent that is refused fails every child row that touches it.
- `packages/org/src/saving/checks/save-checks.test.ts`: A save attempt runs its after triggers on the rows it stored before it is rolled back (docs/explanation/design/saves.md).
