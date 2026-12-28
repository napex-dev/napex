# Roll-up summary values are computed from child rows when read

## Context

A roll-up has no stored value, and the org has its own rules for empty sets, filters and refused saves.

## Decision

SOQL folds the matching child rows on read, holds the earlier value for a parent whose save was refused, and raises a gap for filters it cannot read.

## Consequences

Filter comparison does not follow SOQL comparison, so the two cannot be merged without new cases.

## In the code

- `packages/org/src/formulas/rollup.ts`, `rowsNaming`: The rows whose lookup holds the Id, in order. The store gives the same list until a row of the object changes, so the grouping is kept with it.
- `packages/org/src/formulas/formula-eval.ts`, `rollupValue`: The roll-up's value for the parent with this Id: the non-deleted child rows whose lookup holds it and that pass the filters, folded. COUNT and SUM of no rows are 0, MIN and MAX null (case soql/120); a row without a value in the summarized field is skipped (case soql/121).
- `packages/org/src/formulas/rollup.ts`, `emptyRollupValue`: A roll-up over no child rows: COUNT and SUM are 0, MIN and MAX null (cases soql/120, sobjects/111).
- `packages/org/src/formulas/rollup.ts`, `childRows.held`: A parent whose save was refused keeps the roll-up values it had (case dml/151).
- `packages/org/src/formulas/rollup.ts`, `compareTo.iso`: The org writes a date as its user's locale does (31-12-2021 in da_DK, 12/31/2021 in en_US); ISO is read too.
- `packages/org/src/formulas/rollup.ts`, `compareTo`: A record type filter names the record type, which the store does not map to its Id.
- `packages/org/src/formulas/rollup.ts`, `passes`: As recorded (tests/Tst_RollupFilters): every text operation is case sensitive; an equals list is any-of with its items trimmed, a quoted value is one literal; notContain of a list holds when some item is not contained, not when none is; notEqual with a null value takes text and picklist rows and leaves number and date rows out. The org refuses an ordering operation on text and picklist at deploy.
