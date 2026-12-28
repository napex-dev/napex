# The platform layer's case tables and plan probes are checked by the repository, and plan behaviour is tested only through cases

## Context

The layer states which recorded case supports each behaviour, in a table in the comment at the top of each family file.

## Decision

platform-checks.ts reads that table and the `// standard:` header of each probe case. Every case name written in code must be in its file's table once, and a probe recorded before a phase was added must be recorded again. Unit tests of the layer cover upkeep and what cases cannot reach.

## Consequences

The tables and case headers are data read by code. Removing them fails the checks unless the information moves somewhere the checks read.

## In the code

- `packages/conformance/src/local/platform-checks.ts`, `tableCases`: The cases a file's opening table names. The table is the `|` rows in the comment at the top of the file, before its first statement; columns are behaviour, phase, org setting, case, documentation. A cell may list several cases, comma-separated.
- `packages/conformance/src/local/platform-checks.ts`, `caseNameProblems`: The case names a family file writes in code (a plan probe, a plain verb's case): each must be in the file's table, and each is written once, in a constant, so the table and the plans cannot drift apart.
- `packages/conformance/src/local/platform-checks.ts`, `recordedStandardPlan`: What a plan probe case says about the standard plan it was recorded against: `// standard: a, b, c`, the names of its phases.
- `packages/conformance/src/local/platform-checks.ts`, `objectsOf.described`: The schema lists some objects without a describe file of their own; they have no fields to match or check.
- `packages/conformance/src/local/platform-checks.ts`, `stalePlanProbes`: The plans whose plan probe was recorded before a phase was added to the standard plan, or whose probe is missing or records no standard plan. Such a plan inherits a phase nothing recorded: record the probe again. A plan that names no probe is listed too: a verb that is no plan (`{ plain: '<case>' }`) needs none.
- `packages/conformance/src/local/platform-layer.test.ts`, `phase`: Repository checks over the platform layer: its tables, its plans' probes, and its plans under each org variant. They test the layer's upkeep, not what a plan does; that is tested through cases only.
- `packages/org/src/saving/order-of-execution/default-fields.test.ts`, `field`: What conformance cannot reach of a new record's defaults: the record type a save plan gives a row, and the defaults that stay a Gap.
- `packages/org/src/saving/save.test.ts`, `field`: The order of execution driven through `save`: fake describes, Apex triggers as plain functions, no Apex and no interpreter.
- `packages/org/src/saving/save.test.ts`, `calls.delete`: A delete of a row with no Id is refused after it counts.
- `packages/org/src/saving/save.test.ts`, `quiet`: The depth counts the saves running, not the saves made: the next call starts at the top again.
