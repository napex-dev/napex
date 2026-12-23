# DML runs against an in-memory org, one per run; Ids are Strings

`insert`, `update`, `upsert` and `delete`, as statements and as `Database` methods, save records in the run's **org store**: a map from Id to the record's saved fields, with a deleted flag. Each anonymous run starts with an empty store, as an Apex test method starts with no data. The stdlib's `database` plugin owns the store and the rules; the runtime only routes a DML statement to `Database.<op>(records, true)`. The store lives in `NativeContext.runState`, which plugins get for state that lasts one run. SOQL will read the same store.

What the org does, from cases `dml/001`–`030`:

- **Ids.** After insert the record's `Id` is an 18-character Id with the object's key prefix, and the record prints it last: `Account:{Name=Acme, Id=001…}`. Locally an Id is the key prefix, `5B0`, a base-62 counter and the case-safe suffix. `Object o = a.Id` is a String (`instanceof String` and `instanceof Id` are both true). Setting `Id` to another object's Id throws `TypeException: Invalid id value for this SObject type`.
- **All or none.** A statement, or `Database.insert(records)` without `false`, saves nothing when a row fails. It throws `DmlException: Insert failed. First exception on row 1; first error: REQUIRED_FIELD_MISSING, Required fields are missing: [Name]: [Name]`, with `with id …` after the row when the record has an Id. `getNumDml`, `getDmlIndex`, `getDmlType`, `getDmlFieldNames`, `getDmlMessage` and `getDmlId` describe the failed rows. With `false`, the other rows are saved, and each result's `getErrors()` says why a row failed.
- **Row errors**:
  - A required field is createable, not nillable, not defaulted on create, and not a checkbox.
  - `STRING_TOO_LONG` uses the field's label.
  - A lookup to the wrong object is `FIELD_INTEGRITY_EXCEPTION`.
  - Insert with an Id is `INVALID_FIELD_FOR_INSERT_UPDATE`; update without one is `MISSING_ARGUMENT`.
  - A record that was rolled back is `INVALID_CROSS_REFERENCE_KEY`; a deleted one is `ENTITY_IS_DELETED`.
- **Before any row is checked**:
  - The same record twice in an insert or upsert list throws `ListException`.
  - Delete without an Id throws `ListException: Invalid id at index 0: null`.
  - A null record throws `NullPointerException`.
- **Delete** keeps the Id on the record. Deleting a parent deletes its master-detail children.
- **Savepoints.** `Database.rollback(sp)` restores the store as it was at `setSavepoint()`. Savepoints set after it are gone: rolling back to one throws `TypeException: Savepoint does not exist in this context`. Rolled-back records keep their Ids. Ids are not reused.

The mirror's labels are in the language of the user who built it, and the org's messages are in the running user's language. The scratch org's user is set to English, and the conformance mirror is built as that user.

The comparer masks 18-character Ids whose suffix checks out as `<Id 001 #1>`, numbered by first appearance, in recordings and local runs alike. So a case can print records and Ids, and the same Id twice must still be the same.

## Considered options

- **An Id value type in `Value`.** Apex's `Id` is a type for the compiler, but the org says the value is a String at runtime. A tag would need every String method to accept it as well.
- **The store in the runtime.** DML rules are platform behaviour, like the stdlib's, and the stdlib is written against the plugin API only. The runtime would also need the result classes.
- **One store for a whole test class.** Test methods see no data from each other; a run is the unit. The test runner starts one store per test method (docs/adr/0013).
- **Real Ids from the org in recordings.** They differ on every run, so cases could print no record after insert.

## Consequences

- Not supported yet, and reported as gaps: `merge`, `as user`/`as system` (AccessLevel is accepted and ignored, docs/adr/0022), a failed upsert's message, deleting a record the org never had, and an Id field set to text that is no 18-character Id. (Amended: this list once named `undelete`, upsert on an external Id field, DML options, `releaseSavepoint` and a list with null in it, which are built. The save is the order of execution, docs/adr/0028.)
- Flows, workflow rules and the other automation of the order of execution that is not built do not run (docs/adr/0028). Validation rules, triggers, duplicate rules and default values do (docs/adr/0016, 0024); formula and roll-up fields are computed on read.
- A lookup is checked only for the object its Id points to, not for whether the record exists.
- `StatusCode` values print as their names; the enum's constants (`StatusCode.REQUIRED_FIELD_MISSING`) are not there yet.
