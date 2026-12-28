# The store fills and normalizes field values as the org would on save

## Context

The describe alone settles defaults, checkbox values, blank text and number precision.

## Decision

These are applied to records as they are stored, and test helpers that stand in for platform set-up answer from the same store.

## Consequences

Code that writes rows without these steps produces records an org would never hold.

## In the code

- `packages/org/src/records/store/seed.ts`, `readSeed`: A checkbox always has a value in the org.
- `packages/org/src/records/store/system-fields.ts`, `literalDefault`: A text or number field's literal default (`'standard'`, `5`), from the describe or from a source field's default formula; a real formula is left to its own gap.
- `packages/org/src/records/store/system-fields.ts`, `fillDescribeDefaults`: Gives the fields a new record does not set their describe defaults, in place; a checkbox set to null is false. A field set to null stays null (case dml/309).
- `packages/org/src/records/store/system-fields.ts`, `BLANK_IS_NULL`: The field types whose blank text is stored as null (cases dml/270, tests/Tst_S88Lookups).
- `packages/org/src/records/store/system-fields.ts`, `blankToNull`: A text value that is empty or only whitespace is stored as null, whatever the record held in memory (case dml/270).
- `packages/org/src/records/store/created-date.ts`, `setStoredCreatedDate`: Test.setCreatedDate: rewrites CreatedDate of a record this run created; the platform rejects anything else.
- `packages/org/src/records/store/record-store.ts`, `STANDARD_PRICEBOOK_ID`: The Id Test.getStandardPricebookId returns: one fixed Id of the Pricebook2 prefix. The row itself is not in the store: a test's query finds no Pricebook2 (case tests/Tst_StandardPricebook).
- `packages/apex/classes/src/system/test-data.ts`, `register.statics.calculatePermissionSetGroup`: The groups here are calculated as they are saved, so there is nothing left to do (cases tests/Tst_SetupRowsGroups).
- `packages/org/src/records/store/system-fields.ts`, `SET_ONLY_BY_VIEWING`: `LastViewedDate` and `LastReferencedDate` are set by a user viewing the record, so what a save writes to them is dropped (case describe/259).
