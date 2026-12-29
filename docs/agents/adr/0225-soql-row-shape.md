# A query builds rows and refuses queries in the shape and order the org does

## Context

The org fixes which fields a row holds and in what order, which columns an aggregate has, and which queries it refuses before reading a row.

## Decision

The engine validates first, then builds rows with lookup fields, Id and aliases placed as recorded, and groups in recorded order.

## Consequences

Field order shows in debug output, and moving a check after row reading changes which error a query gives.

## In the code

- `packages/org/src/querying/soql/errors.ts`, `unsupportedOrder`: A custom metadata type is not ordered by a parent's field: no catch clause catches the refusal, and a test reports it bare (case tests/Tst_NpspMdtParentOrder).
- `packages/org/src/querying/soql/errors.ts`, `uncatchable`: The errors the org does not let Apex catch: the query is refused as a whole (cases soql/056-060).
- `packages/org/src/querying/soql/format.ts`, `withFormatColumns`: The describe a record of the query has: the object's, with a text field for each such alias, so `get('alias')` reads it.
- `packages/org/src/querying/soql/format.ts`, `formatColumn`: `FORMAT(f)` of a stored value as text. Another locale or currency, and a datetime or time, are Gaps: no recording says how they read (Gaps `FORMAT() in the locale <locale>`, `FORMAT() of a <type> field`).
- `packages/org/src/querying/soql/aggregate-functions.ts`, `aggregate.sum`: The org adds as Doubles: the sum of Integers is 70.0, of 10.50 and 20.25 is 30.75 (cases soql/049, 050).
- `packages/org/src/querying/soql/aggregate-functions.ts`, `groupingSets`: The fields each group keeps, as flags per GROUP BY field, in the order the org lists them: the grand total first, then the whole key, then the subtotals. ROLLUP(a, b) keeps the leading fields (a b, a, none); CUBE keeps every subset. A field a group does not keep reads null in it.
- `packages/org/src/querying/soql/aggregate-functions.ts`, `groupKeyOf`: GROUP BY folds A to Z and nothing else: é and É, σ and Σ are two groups. COUNT_DISTINCT folds no letter, so it can count more values than GROUP BY makes groups (cases soql/489).
- `packages/org/src/querying/soql/aggregate-functions.ts`, `shownSpelling`: A group's column shows its spelling lowest in code point order, each column on its own, whatever the insert order or ORDER BY (cases soql/488, 490).
- `packages/org/src/querying/soql/aggregate-functions.ts`, `textOrder`: MIN and MAX of text order by the text with A to Z in lower case ('_' before 'a'), then by code points, so 'ABC' is the MIN and 'abc' the MAX (case soql/489).
- `packages/org/src/querying/soql/group.ts`, `checkSpellings`: No case records how unlisted spellings of a picklist group (the org saves them in one spelling, the save here keeps each) or how a case-sensitive field does: GROUP BY, COUNT_DISTINCT, MIN and MAX of either are Gaps (Gaps `grouping unlisted values of <field>, a picklist, that differ only in case`, `grouping values of <field>, a case-sensitive field, that differ only in case`).
- `packages/org/src/querying/soql/aggregate-functions.ts`, `groupRecords`: The records grouped by `keyFor`, once for each set of kept fields (a plain GROUP BY has the one, undefined), in the order a group's first record comes. `keyFor` decides what is one group.
- `packages/org/src/querying/soql/label.ts`, `checkDuplicateFields`: The org refuses a field selected twice, in any case of letters, in the query and in each child subquery; a column under an alias is its own (cases soql/135, 237). The message names the field alone, as the schema spells it, not its relationship path.
- `packages/org/src/querying/soql/label.ts`, `checkLabelTargets`: toLabel only on a picklist, and in the SELECT list on a Record Type's Name (case soql/251). Any other field, through a relationship or on the queried object's own, throws an uncatchable UnexpectedException (cases soql/136, 138-140); picklists are cases soql/110-114.
- `packages/org/src/querying/soql/label.ts`, `checkLabelTargets.check`: A picklist whose values the schema does not list (a global value set) is still a picklist: its values come back as they are.
- `packages/org/src/querying/views/computed-views.ts`, `parentRow`: The parent of a metadata relationship is an EntityDefinition or FieldDefinition the org computes from the object (case metadata/027).
- `packages/org/src/querying/soql/polymorphic.ts`, `isPolymorphic`: A lookup with several targets: the org types its parent `Name`, whatever record it points to.
- `packages/org/src/querying/soql/polymorphic.ts`, `described`: A target's describe, or undefined for one the schema lists but holds no file for (most of What's 94 targets).
- `packages/org/src/querying/soql/polymorphic.ts`, `polymorphicValue`: A parent field's value: `Type` is the record's object name, `Queue` for a queue (case workflow/012); a field its object lacks is null.
- `packages/org/src/querying/soql/relationships.ts`, `joinedLookups`: The lookup fields of the object that FROM joins through: the org's rows hold them before the selected fields (case soql/240).
- `packages/org/src/querying/soql/relationships.ts`, `checkRelationshipNames`: the engine reports the child relationship itself
- `packages/org/src/querying/soql/validate.ts`, `validate`: The org checks every column before it runs the query (case soql/045).
- `packages/org/src/querying/soql/paths.ts`, `valueAt`: validate allows one field past a polymorphic parent
- `packages/org/src/querying/soql/shape.ts`, `build`: A row as the org returns it: selected fields in SELECT order, the lookup field of each parent path where the path is, then Id if it was not selected (cases soql/001, 002, 008). Null values are queried but not set (035).
- `packages/org/src/querying/soql/shape.ts`, `build`: An aliased toLabel through a parent is a column of the parent record (case soql/251).
- `packages/org/src/querying/soql/shape.ts`, `build`: A path through a parent in WHERE adds the lookup field too (case soql/026).
- `packages/org/src/querying/soql/shape.ts`, `build`: Parent records print their Id first (case soql/008).
- `packages/org/src/querying/soql/shape.ts`, `put`: Sets a field the query selected; null values stay unset but count as queried.
- `packages/org/src/querying/soql/shape.ts`, `children`: A child subquery: the children's lookup field and Id come first (case soql/009).
- `packages/org/src/querying/soql/shape.ts`, `children`: `FROM Account.Contacts` names the relationship with its parent in front; another object in front is no relationship path (case soql/192).
- `packages/org/src/querying/soql/group.ts`, `checkAggregate`: A picklist's MIN and MAX follow the order of ORDER BY, its own values and then the rest (cases soql/479, 480). With no values in the schema, or through a polymorphic parent, that order is unknown: a Gap. A multi-select picklist refuses every aggregate function, COUNT included (case soql/481).
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns.having`: HAVING of a picklist's MIN or MAX against text stays a Gap. The org's `<` and `>` there follow neither the picklist's order nor the values' alphabet, and `MAX(StageName) = 'Closed Lost'` matched no group whose MAX is Closed Lost.
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns`: A roll-up summary field cannot be grouped, and the org refuses the query as a whole (case soql/125).
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns`: RecordCount of a duplicate record set is one the platform keeps, and is grouped (case dml/502).
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns.columns`: The columns, in SELECT order. Unaliased aggregates count up from expr0 (case soql/052).
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns`: A date function is an unnamed expression like an aggregate: expr0, expr1 (case soql/130).
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns`: What the org refuses before it reads a row: ORDER BY and HAVING on a field that is not grouped.
- `packages/org/src/querying/soql/group.ts`, `aggregateColumns`: The same refusal through a parent (`Owner.Name`, `account.name`) is a QueryException a catch block takes, and names the field alone; on the object's own field nobody can catch it (cases soql/056-060, 476, 477).
- `packages/org/src/querying/soql/validate.ts`, `invalidField`: A field that is both selected and grouped and that the object lacks is `Invalid field` with the path as written, not `No such column` (case soql/476).
- `packages/org/src/querying/soql/polymorphic.ts`, `namesQueue`: A queue has no Username, and `Owner.Username` of one gives its Name; its other user fields are null (case soql/477).
- `packages/org/src/querying/soql/polymorphic.ts`, `NAMED_BY`: Case has no Name field, but a parent read as `Name` has one: its CaseNumber (case soql/493). Another object without a Name field is a Gap.
- `packages/org/src/querying/soql/polymorphic.ts`, `typeOfParent`: The ELSE fields of TYPEOF are the `Name` object's, not the parent's: `Type` is the parent's object name even where the parent has its own Type field, and the parent is no Account or Case (case soql/492). ELSE fields other than Id, Name and Type are a Gap.
- `packages/org/src/querying/soql/polymorphic.ts`, `checkPolymorphicPath`: A dotted path through a relationship to several object types reads the fields of the `Name` object, so a parent's own field such as `What.CaseNumber` is no column (case soql/494).
- `packages/org/src/querying/soql/polymorphic.ts`, `isHiddenAsName`: A test without SeeAllData does not see a user or queue from before it through a relationship to several object types, so `Owner` of a custom record, Case, Lead or activity is null. One the test inserted or updated is seen, and so is `TYPEOF ... WHEN User`, `ORDER BY`, `GROUP BY` and a lookup that only points to User (cases tests/Tst_HiddenOwner*).
- `packages/org/src/querying/soql/filter.ts`, `filtered`: In such a test a condition on the owner leaves out a record whose owner is hidden, whatever the rest of the WHERE says, but not a condition inside NOT, which reads the real values. Through a parent, only a record with no parent is left out (cases tests/Tst_HiddenOwnerFilters, soql/499).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `valueDot`: A checkbox read through a relationship that holds no record is false, not null (case soql/500). The parent of a polymorphic lookup has no static type, and its one checkbox is `IsActive`.
- `packages/org/src/querying/soql/group.ts`, `grouped`: Without ORDER BY the org lists the group whose first grouped value is null first (case collections/113); the rest keep their order.
