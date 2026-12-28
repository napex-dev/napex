# Seed CSV files and setup records read from an org are read as the org existing data

## Context

Exports and REST rows contain logs, odd Ids, URL placeholders for blobs and unset checkboxes.

## Decision

The reader skips files that name no object, fills checkboxes, keeps the org own Ids, and gives seeded rows without an Id one in a range of their own (5B1, DML uses 5B0).

## Consequences

Tightening the reader rejects real exports, and reusing an Id range collides with DML.

## In the code

- `packages/org/src/records/store/seed.ts`, `readSeed`: Export folders also hold logs (success.csv, error.csv): leave out files that name no SObject.
- `packages/org/src/records/store/seed.ts`, `readSetupRecords`: A datetime column of a setup row: "YYYY-MM-DDTHH:MM:SS.mmmZ", or with the offset `+0000` as the REST API writes it.
- `packages/org/src/records/store/seed.ts`, `readSetupRecords`: A static resource's Body, in base64. The REST API writes a URL there instead, which is kept as unread: a query that reads it stops with a Gap, and the run warns.
- `packages/org/src/records/store/seed.ts`, `readSetupRecords.value`: A schema holds hundreds of thousands of checkbox values: they share two.
- `packages/org/src/records/store/seed.ts`, `readSetupRecords.id`: The org's own rows: some carry an Id without the object's prefix (PermissionSetGroupComponent: 000…).
- `packages/org/src/records/store/seed.ts`, `toValue.ms`: A date alone is its midnight in GMT; the org keeps no milliseconds.
- `packages/org/src/records/store/seed.ts`, `newId`: An Id for a seeded row without one: key prefix, `5B1` (seeded; DML uses 5B0), a counter.
- `packages/org/src/records/run/running-user.ts`, `RUNNING_USER_ID`: The user every run executes as: a User key prefix, then the user range (seeded Ids use `5B1`, DML `5B0`).
