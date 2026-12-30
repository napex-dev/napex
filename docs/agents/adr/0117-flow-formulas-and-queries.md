# A flow formula is translated into the engine's formula, and a batch of flow queries is counted as one

## Context

Flow formulas use merge fields and globals the engine does not know, and the org makes one query for the Get Records of several interviews.

## Decision

Merge fields are rewritten into the engine's names, with a parsed formula kept per expression. A blank number stays blank. queryMany counts a merged query once and then runs each query uncounted.

## Consequences

Both the braced and the bare spellings must stay supported. Counting each interview's query would exceed limits the org does not.

## In the code

- `packages/org/src/formulas/flow-formulas.ts`, `fields`: A flow formula as the formula field it is: built once per expression and type, so the parsed formula and its field types are kept. A flow formula treats a blank number as blank, not as zero (case triggers/046).
- `packages/org/src/formulas/flow-formulas.ts`, `BARE_API`: `$Api.Enterprise_Server_URL_600` written without merge braces, as a formula's own text has it.
- `packages/org/src/formulas/flow-formulas.ts`, `apiUrl`: `$Api.Enterprise_Server_URL_<n>` / `Partner_Server_URL_<n>` as a string literal: the org's SOAP endpoint for API version n/10, `<domain>/services/Soap/c/60.0/<15-character org Id>` (case core/046).
- `packages/org/src/formulas/flow-formulas.ts`, `engineFormula`: The engine's formula for a flow's: `{!$Record.X}` is the field `X`, `{!$Record__Prior.X}` is `PRIORVALUE(X)`, `{!$Setup.Setting__c.X}` stays as it is (the engine reads the hierarchy setting, case triggers/050). `{!Other}` naming another formula of the flow is that formula, inlined in parentheses (a cycle is a gap); `$Flow.CurrentDate` and `CurrentDateTime` are literals of the flow clock. `{!Get_X.Field}` of a Get Records element (`f.elements`) is the global `$get_x.Field`, read from the record that element found, blank when it found none. `{!name}` of a variable or a loop item the formula may read (`f.held`: a text, a number in a number or text formula, a date in a date/time formula, the item of a loop over texts in a text formula) is the global `$name.Value` (case triggers/072, flow questions of #181). `$User.Id` and `$Profile.Name` are literals in a formula of the flow; an entry formula is given neither. A merge field of anything else (a variable of another type, another `$Flow` field, a relationship of `$Record__Prior`) is a gap. `$Record__Prior.X` on a created record is read only by an entry formula, as the global `$record__prior.X` over a record with every field blank, not as `PRIORVALUE(X)`, which there gives the current value (cases triggers/061-064, 066); anywhere else, and for a formula field, a roll-up, `IsDeleted` or a type outside `BLANK_WHILE_NEW`, it raises the Gap `$Record__Prior.<field>, as the record is new`.
- `packages/org/src/formulas/flow-formulas.ts`, `BARE_RECORD`: `$Record.X` and `$Record__Prior.X` written without merge braces, as a flow built from a workflow rule has them.
- `packages/org/src/formulas/flow-formulas.ts`, `sourceOf`: A record as a formula source; none (a Get Records that found nothing) is a record with every field blank.
- `packages/org/src/formulas/flow-formulas.ts`, `emptyTextSource`: In an entry formula, on an insert or an update, a blank text, picklist or Id field is empty, not null, so `ISNULL` of it is false while a blank number or date is null (cases triggers/061, 066, 067). A multi-select picklist stays null, as `ISBLANK` of an empty one is true there.
- `packages/org/src/querying/soql/query-many.ts`, `queryMany`: Counts one query (and its rows) for all of them. Each query then runs on its own, uncounted, for its rows: the same answer as picking its rows from the merged one.
