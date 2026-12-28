# Test.loadData saves through the order of execution as an entry of its own

## Context

Test.loadData looks like an insert of the rows of a CSV, but the recordings (tests/Tst_LoadData*) show an org that checks less than DML does, reports its refusals in other words, and also writes custom metadata records, which DML never does.

## Decision

A load is a save with the entry `testData`. Each check that the org leaves out asks for that entry where the check is. Custom metadata records go to `loadedMetadata` of the run, and every reader of a type's records reads them through `metadataRows`. The returned rows are read back by a query.

## Consequences

Running a load as a plain insert refuses rows an org takes (a malformed email address, a number too large for its field) and gives a default record type an org does not. Refusals whose recorded text is a database error with a connection Id cannot match and stay Gaps: a second record of a unique value, a custom metadata name that is taken, a lookup to a rolled back record, a platform event.

## In the code

- `packages/org/src/saving/test-data/csv.ts`, `csvRows`: It yields a row at a time, because a bad value in row 2 is reported before a quote left open in row 3. The line of a quote error counts line breaks; the line of every other error counts records, without the empty lines.
- `packages/org/src/saving/test-data/csv-records.ts`, `csvRecords`: The header is shown untrimmed in `Unknown field`, and a cell untrimmed in a value's error.
- `packages/org/src/saving/test-data/csv-values.ts`, `NOT_A_NUMBER`: INF and NaN are read, and only the save refuses them, so an error in a later row comes first.
- `packages/org/src/saving/test-data/refusals.ts`, `testEnded`: The org ends the test with a bare message no code can catch.
- `packages/org/src/saving/test-data/load-data.ts`, `showGivenNumbers`: The returned row shows a given number as the Double the org parsed (`12.0`), while a query shows the stored `12`. Opportunity.Probability is the recorded exception.
- `packages/org/src/saving/test-data/loaded-rows.ts`, `LEFT_OUT`: The fields the org leaves out of the returned rows, by object. A standard object that is not listed raises the Gap `Test.loadData of <object>`.
- `packages/org/src/records/run/org-run.ts`, `loadedIds`: The Ids an Id column gives hold for one transaction and for every object together: a test method does not know those of its `@TestSetup`, while it does see the custom metadata loaded there.
