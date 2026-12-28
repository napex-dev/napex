# Each test method runs in its own transaction from what @TestSetup left

## Context

The org isolates test methods from each other and from the org's data.

## Decision

@TestSetup runs once and every method starts from a copy of its states. The org's records are visible only with SeeAllData, and what Napex does not run (inherited test methods, SeeAllData with @TestSetup) is a Gap.

## Consequences

System.runAs is allowed only in tests, restores the previous user and inserts a user not yet saved.

## In the code

- `packages/apex/interpreter/src/index.ts`, `Runtime.runTests`: Runs a loaded test class's test methods, or only those named: each in a transaction of its own, after the class's @TestSetup (docs/explanation/design/tests.md). Throws if the class is not loaded or is not a test class.
- `packages/apex/interpreter/src/index.ts`, `RuntimeOptions.orgData`: The org's existing records, from the user's seed files (docs/explanation/design/data.md). Anonymous Apex sees them; a test method only with @IsTest(SeeAllData=true).
- `packages/apex/interpreter/src/index.ts`, `newRuntime.runTests.inherited`: A superclass's test and setup methods: not run yet, so say so rather than run part of the class.
- `packages/apex/interpreter/src/index.ts`, `newRuntime.runTests.setup`: @TestSetup runs once; each test method starts from a copy of what it left (docs/explanation/design/tests.md).
- `packages/apex/interpreter/src/index.ts`, `newRuntime.runTests.feature`: The org refuses to compile this; its message is not recorded yet (Gap `SeeAllData=true in a class with @TestSetup (the org does not allow it)`).
- `packages/apex/interpreter/src/database/dml-statements.ts`, `runAs`: `System.runAs(user) { ... }` (cases tests/Tst_RunAs): the block runs as the user, whom the standard library reads from the run state; the previous user is back when the block ends or throws. Only a test method may use it.
- `packages/apex/interpreter/src/database/dml-statements.ts`, `runAsVersion`: `System.runAs(Version)` only runs its block: the org counts no statement and keeps the user and the mixed DML rule (case tests/Tst_RunAsVersionCounts). The declared type picks it, since a null Version and a null User raise different errors.
- `packages/apex/interpreter/src/database/dml-statements.ts`, `runAs`: A user not yet saved is inserted, and the record gets its Id (case tests/Tst_RunAs).
