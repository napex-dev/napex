# Roll-up shapes and rule filters are derived from source as the describe would give them

## Context

Source files leave out a roll-up field's type and size, and a roll-up may fold another roll-up. Some platform fields are roll-ups the describe only calls calculated.

## Decision

Shapes are filled in with a fixed number of passes, and platform roll-ups are listed by hand. A duplicate rule filter the schema does not understand is not kept and the rule is marked filtered.

## Consequences

The pass count bounds how deeply roll-ups can fold one another.

## In the code

- `packages/schema/src/rollups.ts`, `PLATFORM_ROLLUPS`: The standard fields the platform keeps as a roll-up, which their describe says only is calculated (case dml/502).
- `packages/schema/src/rollups.ts`, `withRollupShapes`: A roll-up field's type and size as the describe has them, which its source file leaves out: a count and a sum are 18 digits (a sum with the scale of the field it folds), a minimum and a maximum are the folded field's own type. Objects not in `objects` (the child is in another folder) keep what source says.
- `packages/schema/src/rollups.ts`, `withRollupShapes`: A roll-up may fold another roll-up: settle the folded ones first by passing until nothing is left to change.
- `packages/schema/src/automation/rules.ts`, `filterItemsOf`: The conditions of a rule's filter, by their sort order, when each is an operation the schema knows and on the rule's own object (cases dml/253, 306); anything else is not kept.
