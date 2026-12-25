# Data

## One in-memory org per run

DML saves to the run's **org store**, and SOQL reads it. The rules are platform behaviour, so they live in `org` and not in the runtime. An embedded database was rejected: null order, picklist order, case-insensitive comparison and computed fields would be split between SQL and TypeScript.

An Id is a String at run time: key prefix, `5B0`, a base-62 counter and the case-safe suffix. Counters never go back, so rolled-back records keep Ids that are not reused. Rows from seed data use `5B1`, the running user `5B2`. Recordings mask Ids by first appearance.

## The store has two layers

The **seed layer** holds the existing records, is frozen, and is shared by every run built from it. The **run layer** holds what the run changed. A seed record that is changed is copied into the run layer. Don't simplify this to one map: a snapshot would copy the whole seed.

A mark names a version of the run layer, and a rollback undoes the steps since. A mark therefore costs nothing, where copying made inserts in a loop grow with the square of the records. Every change goes through a step; a direct write to the maps is not undone.

`rowsOf` returns the same array until a row of the object changes, so indexes are kept by that array.

## Querying is one part behind one entry

`org/querying` takes the org run, what only the caller knows (the `Querier`) and a parsed `Query`, and gives rows in named steps: validate, find rows, filter, group, sort, shape. SOQL, SOSL and ordering are its folders. The views the org computes are sources of rows listed in one place, `views/computed-views.ts`. The runtime reaches it through the engine that `apex-classes/database` registers, which shapes the rows as a List; flows and custom metadata call the entry.

A row prints its fields in SELECT order. Reading a field that was not selected throws, as in the org. Rows without ORDER BY come back in insert order, which the org does not promise. Groups without ORDER BY come back in the order of their first row. The org's order follows neither the rows nor the values (case tests/Tst_Q90Group), so a test that needs one needs an ORDER BY.

## Seed data is CSV files the user exports

`SeeAllData=true` tests and anonymous scripts read the org's records. The user supplies them as `<SObject>.csv` files. They are read and typed before any code runs, so a bad file fails with its file, row and field. Pulling records on each run was rejected: tests would depend on a connection.

## Formulas run on a vendored engine

`packages/formula` is a copy of [sf-formula-parser](https://github.com/jetstreamapp/sf-formula-parser), changed in place: its numbers, blanks and date rules differed from the org's. `VENDORED.md` lists each change, and the files keep upstream's layout so that fixes can be copied over.

Formula fields are computed when read and never stored. A field without a blank setting treats blanks as blanks. A result the org shows as `#Error!` reads as null, and any other engine error is a Gap.

## Roll-up summaries are computed on read

A roll-up is computed from the child rows in the store, wherever a query reads it. COUNT and SUM of no rows are 0, MIN and MAX null. A filter operation that no case pins is a Gap. When a child's change moves a roll-up, the parent is [saved](saves.md#a-childs-change-saves-its-parent).

## JSON follows the org's output, order included

The org's JSON is Jackson's, and its orders are not the ones a reader would guess. Maps serialize in reverse insertion order. An Apex object writes its superclass's fields first, each class's in reverse alphabetical order. A deserialized SObject lists its fields in Java hash order. Tests compare JSON with literals, so Napex copies all three.
