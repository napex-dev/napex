# Object and field permissions are checked once, before the order of execution, and depend on the access mode and API version

## Context

The org refuses access differently for a statement, a Database method, a query and a subquery, and classes below API 67 check no object or field permission by default.

## Decision

Save, query and search each take one access view and refuse or strip as the org does for that entry point.

## Consequences

Moving a check later or unifying the refusals changes exception types and messages that cases record.

## In the code

- `packages/org/src/access/permissions/save-refusals.ts`, `lockedFields`: A field the org never writes (a formula, an autonumber) has no permission to refuse.
- `packages/org/src/access/permissions/save-refusals.ts`, `lockedFields`: A field set to a value is checked, even if the row holds it already; one the record got from a query and left alone is not, unless the user cannot read the object and the field holds a value (case tests/Tst_UpsertMixedUserMode). An insert leaves a null and a default alone (newSObject(null, true) sets every default and the org does not count them).
- `packages/org/src/saving/checks/save-access.ts`, `FROM_ID`: The records Database.delete made from an Id: a refusal of one names no Id in the DmlException (cases tests/Tst_Sharing).
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked`: Saves as the call asks, after the running user's permissions are checked. A user who may not read an object is refused (SecurityException); one who may not do the verb gets a TypeException all or none, a row's error in a partial save; a row that sets a field the user may not edit fails with CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY, the others save.
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked.access`: One view for the checks, which all come before the save.
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked`: A save that names no mode, in a class below API 67, checks no object or field permission, only the records (case tests/Tst_ApiVersionAccess).
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked`: To a user who may not read the object, an undelete of Ids or of a `List<SObject>` finds no record with that Id (a DmlException, INVALID_ID_FIELD), while a record or a list typed as the object throws the SecurityException, or reports UNDELETE_FAILED in a partial save (case tests/Tst_UndeleteShapesUserMode).
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked`: The DmlException of an all-or-none undelete holds every refused row, not only the first (case tests/Tst_UndeleteShapesUserMode).
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked`: An object the user may not read is refused: the exception of an all-or-none save, a row's error in a partial one (case tests/Tst_MinimumAccessDatabaseUserMode).
- `packages/org/src/access/permissions/save-refusals.ts`, `fieldsAheadOf`: An all-or-none upsert in user mode reports a field the user may not edit before the verb's TypeException, and for a `List<SObject>` without a match field before the object's SecurityException too. The DmlException of a field refusal names index 0 whatever the row, with the row's Id (case tests/Tst_UpsertMixedUserMode).
- `packages/org/src/access/permissions/save-refusals.ts`, `lockedFields`: An upsert counts a new row's nulls and defaults, except a null reference. A `List<SObject>` upsert names the fields in a Java HashMap's order, its table starting small (case tests/Tst_UpsertMixedUserMode).
- `packages/org/src/saving/checks/save-access.ts`, `saveChecked`: The SecurityException of an all-or-none upsert on a match field cannot be caught (case tests/Tst_UpsertMixedUserMode).
- `packages/org/src/querying/sosl/find.ts`, `find.access`: An object the running user may not read refuses the whole search; a field it may not read is no column, as in SOQL (case tests/Tst_SoslAccess).
- `packages/org/src/querying/sosl/find.ts`, `find.mode`: A search that names no mode runs in the mode of its class's API version, as a query does (case tests/Tst_ApiVersionAccess).
- `packages/org/src/access/permissions/inaccessible.ts`, `schemaAllows`: Whether the schema lets the access type touch the field at all: a formula or a master-detail field that cannot be moved is no creatable or updatable field of anyone's (case tests/Tst_FieldAccessRelations).
- `packages/apex/classes/src/database/security.ts`, `stripped`: A copy of the record without the fields the running user may not have for the access type. The strip never refuses a queried row: the field it removes is one the copy no longer has queried, so reading it throws (cases tests/Tst_FieldAccess). The parents and children the record holds are stripped the same way, by their own objects (case tests/Tst_FieldAccessRelations); what is removed from them is listed by their object, and the root's index is the one modified.
- `packages/apex/classes/src/database/security.ts`, `stripped`: Child records of an object the user may not have are dropped: the list stays, empty, and nothing is reported removed (case tests/Tst_FieldAccessRelations).
- `packages/apex/classes/src/database/security.ts`, `stripped.view`: The lookup a subquery adds to its rows is not one the query selected: the strip neither keeps nor reports it (case tests/Tst_FieldAccessRelations).
- `packages/apex/classes/src/database/security.ts`, `getRecords.impl.names`: The list is of the records' own type when they share one (case auth/006).
- `packages/org/src/querying/soql/errors.ts`, `refusal`: What a query refused for access throws: WITH SECURITY_ENFORCED says one thing of an object and a field alike (case tests/Tst_ApiVersionAccess).
- `packages/org/src/querying/soql/validate.ts`, `admit`: A query that names no mode, in a class below API 67, checks no object or field permission (case tests/Tst_ApiVersionAccess).
- `packages/org/src/querying/soql/validate.ts`, `admit`: A user who may not read the object: COUNT() is refused for the access, any other query does not know the object.
- `packages/org/src/querying/soql/validate.ts`, `validate.check`: A field the running user may not read is not a column to it (cases tests/Tst_FieldAccess).
- `packages/org/src/querying/soql/validate.ts`, `validate.check`: An access refusal does not end the walk: the first one is thrown once every name is read, so `getInaccessibleFields()` names them all, and a column that does not exist still wins (case tests/Tst_QueryInaccessibleFields).
- `packages/org/src/querying/soql/inaccessible-fields.ts`, `Refusals.name`: A lookup to an object the user may not read is never named (cases tests/Tst_QueryInaccessibleFieldsEdges, Tst_QueryInaccessibleFieldsJoins).
- `packages/apex/classes/src/system/exceptions.ts`, `getInaccessibleFields`: Each call gives a new read only map over the same sets, so a name added to a set is there the next time (cases tests/Tst_QueryInaccessibleFieldsEdges, Tst_QueryInaccessibleFieldsJoins).
- `packages/org/src/access/permissions/save-refusals.ts`, `queriedFirst`: A `List<SObject>` upsert without a match field whose first record came from a query, of an object the user cannot read, refuses that object as "Do not have access to unspecified entity" before any field, all or none or partial (case tests/Tst_UpsertMixedUserMode).
- `packages/org/src/access/permissions/save-refusals.ts`, `fieldsAheadOf`: A match field the user cannot read throws SObjectException for a partial upsert too (case tests/Tst_UpsertMixedUserMode).
- `packages/org/src/access/permissions/save-refusals.ts`, `recordRefusal`: A partial undelete keeps the Id of a record refused by sharing (case tests/Tst_Sharing).
