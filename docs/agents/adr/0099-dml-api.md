# Database methods and DML statements share one save path and reproduce the org's overload quirks

## Context

The Database class has many overloads with AccessLevel, allOrNone and DmlOptions, and savepoints interact with queued jobs and DML limits.

## Decision

Every verb goes through the order of execution; the overloads only read arguments. The records a run inserts and its savepoints live in run state.

## Consequences

Every anonymous script starts with an empty org. A null or missing option keeps the org's meaning, for example optAllOrNone left null is not all or none.

## In the code

- `packages/apex/classes/src/database/database-access.ts`, `overloads.nullRecord`: A null record: upsert has a message of its own (case dml/035).
- `packages/apex/classes/src/database/database-access.ts`, `overloads`: Without allOrNone: (records, AccessLevel) is allOrNone = true (case dml/045).
- `packages/apex/classes/src/database/database-access.ts`, `overloads`: Delete by Id, without an AccessLevel: the Id names the record to delete (case order/001).
- `packages/apex/classes/src/database/database-results.ts`, `statusCode.made`: One object per code, so `==` finds two of the same code equal.
- `packages/apex/classes/src/database/database-results.ts`, `bindMap`: The binds of Database.queryWithBinds: names lowercased, as the query finds them (case soql/042).
- `packages/apex/classes/src/database/database-statement.ts`, `STATEMENT`: The name of the static: not a name Apex can write, so a statement is never `Database.insert`.
- `packages/apex/classes/src/database/database-statement.ts`, `statement`: Saves the records a statement names: its verb, the records, and for an upsert the field token the rows are matched by.
- `packages/apex/classes/src/database/database.ts`: DML against the run's in-memory org (docs/explanation/design/data.md, cases dml/*): insert, update, upsert and delete, as statements and as Database methods, with savepoints. The records a run inserts live in its run state, so every anonymous script starts with an empty org, as a test method does. The save itself is the order of execution (org/).
- `packages/apex/classes/src/database/database.ts`, `databaseClasses.register`: Options: optAllOrNone, and DuplicateRuleHeader.allowSave (dml-options.ts); optAllOrNone left null is not all or none (case dml/032).
- `packages/org/src/records/run/savepoints.ts`, `releaseSavepoint`: Releasing a savepoint also releases those set after it; rolling back to any of them is then a TypeException (cases dml/035-040).
- `packages/org/src/records/run/savepoints.ts`, `positionOf`: Releasing is a DML statement of no rows, as setting and rolling back are (case dml/266).
- `packages/org/src/records/run/savepoints.ts`, `rollback`: Rolling back drops the savepoints set after this one (case dml/028).
- `packages/org/src/records/run/savepoints.ts`, `setSavepoint`: A savepoint is told from another by itself, not by the state it marks: two set with nothing between them are two, and releasing the first releases the second (case dml/913).
- `packages/apex/classes/src/database/dml-call.ts`, `dmlOptions`: What a Database.DmlOptions gives a save: whether it is all or none (only when optAllOrNone is true, case dml/032) and the options a save check reads.
