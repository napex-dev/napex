# A mark of the org store is a version, and a rollback undoes steps

In docs/adr/0026 a mark copied the run layer. A mark is taken at every DML statement and save attempt, so a test that inserts records in a loop copied all of them each time, and the cost grew with the square of the records.

The run layer (`stdlib/src/record-run.ts`) now keeps one set of maps and, for each change, the step that undoes it. A mark names a version: it closes the list of steps since the last one. A rollback takes the steps between the two versions and turns each into its opposite, so the store can go to an earlier version and forward again, as reading a roll-up's value before a save does. The layers, the interface and the copy that carries `@TestSetup` into a test method are as docs/adr/0026 says.

`rowsOf` returns the same array until a row of the object is stored, purged or rolled back. What is worked out from the rows (the rows by lookup, for roll-ups) is kept by that array.

## Considered options

- **Persistent maps**, where a mark is the root of a tree. A mark and a rollback cost nothing, but every read costs several steps, and reads are far more frequent.
- **An undo log without a way forward.** Rejected: reading at a mark must come back.

## Consequences

- A mark costs nothing, and a rollback what changed since. Reading at a mark (`atMark`) costs the changes twice, so read all that is needed in one visit.
- A change to the run layer goes through a step. One that writes to its maps directly is not undone.
