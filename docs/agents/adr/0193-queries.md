# Query-like results that are computed or cursored follow the org's limits and refusals

## Context

Activity views, aggregate queries, cursors and query locators count, order and refuse differently from a plain query.

## Decision

Activity lists are computed when the query runs, aggregate rows are counted by the functions selected, locators hold the rows found when made, and cursors hold which rows were found and who made them, reading their values at each fetch.

## Consequences

Cases where the org's cut is not recorded stay Gaps. A locator has a single shared position (Gap `an Event under way or ended today in OpenActivities or ActivityHistories, where the org's open/closed cut is not recorded`).

## In the code

- `packages/org/src/querying/views/activity-views.ts`, `isActivityView`: OpenActivity and ActivityHistory are read only through a child list: a query that names one is refused (cases soql/094, 095).
- `packages/org/src/querying/views/computed-views.ts`, `namedInFrom`: An entity a query may not name in FROM: an activity view, or a platform event, which is published to the event bus and never stored (cases soql/094, 095, events/010).
- `packages/org/src/querying/views/activity-views.ts`, `isOpen.start`: soql/091 only has Events wholly in the future or wholly in the past, so it cannot tell the org's rule apart from "EndDateTime in the future". Salesforce documents ActivityDateTime >= now (open) and ActivityDate \< today (history); the two differ for an Event under way or one that ended today, so those are not implemented.
- `packages/org/src/querying/soql/group.ts`, `grouped.queryRows`: What a group counts toward the query rows limit (case soql/195), given the aggregate functions of the SELECT: a function that reads field values (SUM, MIN, MAX, AVG, COUNT_DISTINCT), or none, counts every source row; COUNT alone counts one.
- `packages/org/src/querying/soql/held-rows.ts`, `refuseForCursor`: A cursor takes no COUNT(), child subquery or aggregate, each a QueryException when it is made (case soql/491).
- `packages/org/src/querying/soql/group.ts`, `checkAggregate`: A custom metadata type takes no aggregate function on any field, COUNT() aside: the refusal comes at compile or run time and counts no query. A GROUP BY with no function ends the org's whole script with INVALID_OPERATION, so it is a Gap (cases limits/024, compile/253).
- `packages/org/src/querying/soql/held-rows.ts`, `holdRows`: A cursor on a custom metadata type is refused as one on an external object (case limits/021).
- `packages/org/src/querying/soql/held-rows.ts`, `refuseOtherUser`: Only the user who made a cursor fetches it, after the position and size checks (FatalCursorException). That user's fetch checks no sharing, object or field access again, from a class of any sharing (case tests/Tst_CursorAccess). The org reads a property bound in a cursor's query 8 times when the cursor is made; Napex reads it once, and no case holds this.
- `packages/apex/classes/src/database/cursors.ts`, `cursorsClasses.register.withBinds`: The query of a cursor with binds: a bind the map lacks is the org's QueryException (case soql/151).
- `packages/apex/classes/src/database/database-access.ts`, `databaseAccessClasses.register.Positioned`: A locator hands out one position: every iterator() of it goes on from where the last stopped (case soql/153).
- `packages/apex/classes/src/database/database-access.ts`, `register.statics.getQueryLocatorWithBinds`: The binds of a locator are found by their exact name, unlike queryWithBinds (case soql/073).
- `packages/org/src/querying/soql/held-rows.ts`, `heldPage`: A page reads on past deleted rows until it is full, then past the deleted rows that follow: they count as deleted, and the next index is the next row still there, or 0 (case soql/482). `fetchPage(0, 0)` ends an org script with System.UnexpectedException, so a page of size 0 is a Gap.
- `packages/apex/classes/src/database/cursors.ts`, `leveled`: getCursor and getPaginationCursor take SYSTEM_MODE in anonymous Apex, which the forms with binds refuse there (case soql/497).
- `packages/apex/classes/src/database/cursors.ts`, `fetched`: A page with no rows still counts one query row; an empty `Cursor.fetch` counts none (case soql/482).
- `packages/apex/classes/src/database/cursors.ts`, `cursorsClasses.register.plain`: Making a cursor counts no query and no locator row; each fetch counts one query and its rows (case limits/018).
- `packages/apex/model/src/query-excerpt.ts`, `windowStart` and `windowEnd`: a query compile error shows the query from the word holding the 31st character before the error column to the end of the word holding the 31st after it; a word ends at whitespace or a comma, also inside a string literal. A query over several lines gets the message alone (cases soql/324, 335).
- `packages/apex/type-checker/src/database/soql-columns.ts`, `columnShifts`: the org counts the column in its own rewriting of the query (spaces around an operator, ` ASC NULLS FIRST` after an ORDER BY term), so past one of those, or a bind, the column is not known and the message stands alone.
- `packages/org/src/querying/soql/aggregate-functions.ts`: GROUP BY without ORDER BY gives the groups in an order the org does not pin to the data or the sort order; Napex gives its own, the order of each group's first row, and the case compares without order (tests/Tst_Q90Group). The maintainer accepted this as an undefined order: a Gap would stop ordinary code over an answer the org does not promise either.
- `packages/org/src/querying/soql/aggregate-functions.ts`, `quotient`: The org adds a SUM in decimals and divides an AVG exactly, then holds the answer as the nearest double: 0.1 and 0.2 sum to 0.3, three of 1.1 average to 1.1, and a stored value of 33 decimals sums to 17 digits (case soql/342).
- `packages/org/src/querying/views/computed-views.ts`, `refuseViewAggregate`: A view refuses an aggregate query before the grouping checks: UserRecordAccess every one (cases soql/343, 346), EventBusSubscriber a COUNT(Id) as a column type that takes no COUNT (case soql/344; another aggregate of it: Gap `an aggregate query of EventBusSubscriber`). ObjectPermissions is refused for its ungrouped field, before the grants its rows hold are looked at (case soql/345).
- `packages/org/src/querying/views/entity-definitions.ts`, `foundBy`: The first condition on QualifiedApiName or DurableId, when it is `=`, `IN` or an OR of them, names the objects: it ignores case, and its values in character code order are the order of the rows. A later one on the other field is exact (cases soql/549, 557). Found any other way, several rows have an order with no rule: a Gap without an ORDER BY (case soql/545).
- `packages/org/src/querying/views/entity-definitions.ts`, `NEVER_EQUAL`: `=` and `IN` on Id, the sharing models and DeploymentStatus match no row, and `!=` every row, whatever they read (case soql/553).
- `packages/org/src/querying/views/entity-facts.ts`, `derivedOf`: A Share, History or ChangeEvent object has the facts of its custom object: the sharing models, and the label and DurableId with the kind added (case soql/550). One the schema cannot settle stops a query that finds it, and no other.
- `packages/org/src/querying/views/standard-entities.ts`, `STANDARD_ENTITIES`: The rows of the standard objects, the same in seven orgs: flags, sharing models, key prefix and publisher `System` (cases soql/591-594). `ONLY_IN_SYSTEM_MODE` lists the 121 that user mode lacks, by name as well (cases soql/602, 603). `ONLY_BY_NAME` lists 8 that QualifiedApiName or DurableId finds and nothing else does (case soql/603). An object outside the table is a Gap.
- `packages/org/src/querying/views/standard-entities.ts`, `TIED_BY_LABEL`: Objects with the same Label come in an order no rule explains, the same for ASC and DESC (case soql/600). Another tie is a Gap.
- `packages/org/src/querying/views/entity-facts.ts`, `derivedOf.scanned`: The org finds `<Name>__History` of an object that tracks no history by its name, until the transaction has listed every object (a query by another field, or a global describe); from then on it has no row (cases soql/603, 604). Before that it is a Gap.
- `packages/org/src/querying/views/entity-definitions.ts`, `unordered`: Several rows with no ORDER BY came in one order in six orgs and in another in the seventh, so a list of them is a Gap. A for loop over more than 200 rows throws before its first row, whatever their order (cases soql/599, 603), so there the Gap gives way to that exception.
- `packages/org/src/querying/views/entity-definitions.ts`, `sortKeys`: An ORDER BY of a field the query does not select sorts nothing, DurableId aside (case soql/559).
- `packages/apex/model/src/sobjects.ts`, `readField.comesUnasked`: A row of EntityDefinition holds its DurableId without being asked, and still refuses to be read for it (cases soql/554, 559).
