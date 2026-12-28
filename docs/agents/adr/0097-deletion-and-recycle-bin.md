# Delete, empty and undelete follow the org recycle bin, including what goes with a record

## Context

Deleted records stay as deleted rows until the bin is emptied, and some setup rows depend on the record deleted.

## Decision

Emptying the bin and undelete treat their input as rows of one DML statement, refuse what the org refuses, and purge or restore dependent rows with the record.

## Consequences

Simplifying the input handling or the dependent-row loops changes errors and query results that cases record.

## In the code

- `packages/apex/classes/src/database/recycle-bin.ts`, `idsOf`: The Ids named by a record, an Id, or a list of either. A list of Ids and a list of records are one overload to the runtime (type arguments are erased).
- `packages/org/src/saving/recycle-bin/recycle-bin-emptying.ts`, `emptyRecycleBin`: Empties each Id from the bin, as one DML statement of that many rows; an Id that is not in the bin is that row's error.
- `packages/org/src/saving/recycle-bin/recycle-bin-emptying.ts`, `emptyRecycleBin`: The org refuses an empty list with an exception no catch block takes (case dml/263).
- `packages/org/src/saving/recycle-bin/recycle-bin-emptying.ts`, `emptyRecycleBin`: A success has no errors list at all: getErrors() is null (case dml/303).
- `packages/org/src/records/store/hidden-setup-rows.ts`, `dropSetupRows`: A role is deleted: its groups, and the memberships that name them, go with it for good (case sobjects/104). A group is deleted: its memberships go (case order/011).
- `packages/org/src/records/store/hidden-setup-rows.ts`, `dropSetupRows`: A copy: the loop purges the rows it iterates.
- `packages/org/src/records/store/hidden-setup-rows.ts`, `hiddenFromQuery`: A query for Groups lists the RoleAndSubordinates groups only when its WHERE names the Type: the org's unfiltered counts hold the Role and RoleAndSubordinatesInternal groups of a role (cases sobjects/101, 106, 107).
- `packages/org/src/saving/recycle-bin/undelete.ts`: Undelete: the `undelete` statement and Database.undelete name the records to bring back from the recycle bin (case soql/129); the save is the order of execution's. A master record's undelete brings back the children its deletion took with it.
- `packages/apex/classes/src/database/database-undelete.ts`, `undeleteTargets`: The records an undelete is given: a record, an Id or a list of either. Saving takes an Id as a record that has only its Id.
- `packages/apex/classes/src/database/database-undelete.ts`, `undeleteClasses.register`: List\<SObject> and List\<Id> are one overload to the runtime (type arguments are erased): the items tell them apart.
- `packages/apex/classes/src/database/database-undelete.ts`, `register.statics.undelete`: With an AccessLevel: checked, then ignored, as the other Database methods do (case dml/262, docs/explanation/design/principles.md).
