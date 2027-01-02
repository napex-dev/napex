# A for loop over a query reads its rows in the org's batches

## Context

The org does not read all rows of `for (... : [SELECT ...])` at once. How many it has read shows in the size of each list, in the query rows counted, and in what a later row holds when the loop's own DML changed it.

## Decision

The query runs once and fixes the Ids and their order. The loop then takes batches from the querying part, and each batch reads its rows as they are then. Lists and records follow different rules, both recorded (cases soql/501-513, limits/028).

## Consequences

- A list holds 200 rows. The next list is read before the body runs, so a change made in one round shows two rounds later. No rows give one round with an empty list.
- With a record as the variable the first 200 rows are read, and then all the others at once.
- A row that is deleted before its batch is read is left out. A batch whose rows are all deleted ends the loop, whatever comes after it.
- Parents and their child rows share the 200 of a batch. A parent with more than 199 child rows comes alone, with 199 divided by the number of child queries, rounded up, at hand for each. The others come 200 at a time in a for loop over them, and any other read of them is a QueryException.
- Query rows count as they are read: parents and the child rows that were not at hand, but not those that were.
- An aggregate query gives all its rows in one list.
- `Database.query` loops this way; `Database.queryWithBinds` gives a plain list, and the org refuses any loop variable of it but SObject (cases compile/310, 311).
- The map of `getPopulatedFieldsAsMap` holds the child rows at hand without an error (case soql/514).
- JSON, a component's value and Security.stripInaccessible of a record with child rows that are not at hand are Gaps (Gap `<feature> of a record whose child rows a for loop over a query holds in part`).

## In the code

- `packages/org/src/querying/soql/query-loop.ts`, `queryBatches`: The rows a batch holds, and what it counts in place of what the whole query counted.
- `packages/org/src/querying/soql/query-loop.ts`, `keepAtHand`: The child rows of a parent that stay with it (cases soql/506, 510).
- `packages/org/src/querying/soql/query-loop.ts`, `laterChildren`: The other child rows, read again by every loop over them (cases soql/509, 512). The rows of an activity view are a Gap (Gap `more rows of <object> than a for loop over a query has at hand`).
- `packages/apex/classes/src/database/query-engine.ts`, `oneAhead`: A loop with a list as its variable reads one batch ahead (cases soql/502, 504).
- `packages/apex/classes/src/database/query-engine.ts`, `refuseVariable`: A variable of another object than the rows cannot be caught. A list is refused with no rows too, a record only when there is one (case soql/513).
- `packages/apex/interpreter/src/compile/loop-rows.ts`, `loopedRows`: Only a query written in the loop is read in batches: a list from a variable or a method is there already.
- `packages/apex/type-checker/src/database/results.ts`, `holdsItsType`: The calls whose List of SObject the org holds the loop variable to (cases compile/310, 311).
- `packages/conformance/org/clean.apex`, `deletedByThisCase`: An emptied row stays readable with ALL ROWS for weeks. Emptying every one again goes over the 10,000 rows of a transaction once cases with many activities have run in an org.
- `packages/org/src/querying/soql/query-loop.ts`, `queryBatches`: More than one batch of rows with no Id is not recorded (Gap `a for loop over more than 200 rows with no Id`).
