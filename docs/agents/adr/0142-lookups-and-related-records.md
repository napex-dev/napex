# Lookups and relationships are enforced only where the run can tell what the org would answer

## Context

A run does not always hold every row a lookup may name, and the org words refusals differently by target and relationship kind.

## Decision

Missing, deleted and inactive targets are refused for objects whose rows the run holds in full. Deletes take cascades and clear lookups without running triggers for them, and a restricted delete is refused after the before delete triggers.

## Consequences

Extending a check to a lazily loaded setup object would refuse valid Ids. Relationship walks skip objects with no rows so that they are never described.

## In the code

- `packages/org/src/saving/checks/field-checks.ts`, `fieldErrors`: A checkbox is never null: one set to null refuses the insert or update (case triggers/049).
- `packages/org/src/saving/checks/field-checks.ts`, `missingTarget`: A lookup or owner to a record that does not exist or is deleted, and an owner changed to an inactive user (cases tests/Tst_LookupExists, Tst_OwnerValidation). A record the org's source holds and the run does not is taken to be there, and so are the ones the platform makes without a stored row (`madeByThePlatform`: the running user, the standard price book, a record type of the schema).
- `packages/org/src/saving/checks/field-checks.ts`, `inactiveOwner`: The org refuses a save that gives a record an inactive owner, on insert or by changing `OwnerId`; a record that keeps the owner it has saves, deletes and undeletes (case tests/Tst_InactiveOwner). It names a custom object by its entity Id, and no object at all when it refuses to change the owner of a Lead. A before trigger that sets such an owner is refused too, and merge keeps one (case tests/Tst_InactiveOwnerElsewhere). The objects of `INACTIVE_OWNER_RECORDED` and custom objects are recorded; on any other, an inactive owner is the Gap `an inactive user as owner of <object>`, kept or not.
- `packages/org/src/saving/checks/field-checks.ts`, `notThere`: A single-target lookup to an object of `ACCESS_REFUSED` reports the access it lacks, with the Id of 15 characters (a UserRole without one); the rest the key. Any other target is the Gap `lookup <field> set to a <object> record that is not there` (case tests/Tst_S88Lookups).
- `packages/org/src/saving/checks/field-checks.ts`, `pointsTo`: An owner is of a type the field's `referenceTo` names, a user or a queue (cases tests/Tst_OwnerValidation, Tst_SetupRows, Tst_S88Lookups).
- `packages/org/src/saving/checks/lookup-filter.ts`, `isRecordTypeId`: A record type Id of an org, which the project's source does not say: a path through one cannot be read, and raises a Gap.
- `packages/org/src/saving/checks/lookup-filter.ts`, `heldAt`: The org refuses to deploy a $Source path through a relationship.
- `packages/org/src/saving/checks/lookup-filter.ts`, `named`: What `equals` and `notEqual` mean by a value written for a picklist: the value of the entry labelled so, else the value written (case dml/544).
- `packages/org/src/saving/checks/lookup-filter.ts`, `comparable`: The text an item compares; a record type the filter names by name is compared with the name of the record type held. Where it cannot be known, a Gap: a filter item never passes unevaluated.
- `packages/org/src/saving/checks/lookup-filter.ts`, `NEW_ID`: An Id no record has: what a new row's `$Source.Id` is to its filters, which the org checks with the Id the row will have.
- `packages/org/src/saving/order-of-execution/delete-relations.ts`, `heldBy`: A field declared on Activity is listed under this one child of the parent and held by Task and Event (case tests/Tst_DeleteClearsLookups).
- `packages/org/src/saving/order-of-execution/delete-relations.ts`, `naming`: Most child relationships of a standard object have no row at all: those are never described.
- `packages/org/src/saving/order-of-execution/delete-relations.ts`, `deleteWithRelations`: Deletes a record with what its delete takes along: master-detail children, the records of the standard cascades (an account's contacts and opportunities), and so on down. No trigger runs for those. A lookup that named any of them is cleared. Returns every Id deleted.
- `packages/org/src/saving/order-of-execution/delete-relations.ts`, `deleteWithRelations.found`: A deleted record's lookup is cleared too (case dml/472); a cascade has nothing to do with a record already deleted.
- `packages/org/src/saving/order-of-execution/delete-relations.ts`, `restrictedDeleteRefusal`: The refusal of a delete that a related record forbids, or null. It is made after the before delete triggers, which may remove that record (case dml/475).
