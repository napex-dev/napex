# Permission sets are expanded in one place, and setup objects are kept apart from data objects as in the org

## Context

Access depends on profiles, permission sets, groups and muting sets, and the org forbids mixing some DML in one transaction.

## Decision

heldBy is the single implementation of group expansion. A list of setup objects, with its recorded exceptions, drives both mixed DML and what every test can see.

## Consequences

Changing the object list affects test data visibility as well as mixed DML.

## In the code

- `packages/org/src/access/permissions/held-sets.ts`, `Route`: One way a set is held: the set, and the muting sets of the group it comes through. A set held several ways gives what any one of them leaves it (docs/explanation/design/access.md).
- `packages/org/src/access/permissions/held-sets.ts`, `Held.rows`: The rows of the held sets, for the user permissions they grant. Muting a user permission has no effect (case tests/Tst_PermissionSetKinds).
- `packages/org/src/access/permissions/held-sets.ts`, `MUTING_PREFIX`: The Id prefix of a muting permission set: a group lists it among its components, and what it lists is taken from the group's members (case tests/Tst_PermissionSetKinds).
- `packages/org/src/access/permissions/held-sets.ts`, `heldBy`: What the user holds, read from the rows as they are now: a caller keeps it for one operation at most.
- `packages/org/src/access/permissions/held-sets.ts`, `heldBy.routes`: The set a group owns is held like any other: its rows are already less what the group mutes (case tests/Tst_MutedAccess).
- `packages/org/src/saving/checks/mixed-dml.ts`, `SEEN_BY_EVERY_TEST`: The objects besides mixed DML's that a test without SeeAllData sees the org's rows of: the users and profiles they point at, and what no source holds, the org-wide addresses and email templates (docs/explanation/design/project.md).
- `packages/org/src/saving/checks/mixed-dml.ts`, `SEEN_BY_EVERY_TEST`: A Group mixes with data objects, though its members do not (case tests/Tst_MixedDmlCustomSetting); the groups of the org's roles are seen by every test.
- `packages/org/src/saving/checks/mixed-dml.ts`, `isSetupObject`: Whether an object is one whose seeded records every test sees, not only SeeAllData tests (docs/explanation/design/project.md): the setup objects of mixed DML, and the others a test sees in an org.
- `packages/org/src/saving/checks/mixed-dml.ts`, `isSetup`: Whether the rows are of a setup object (true), a data object (false), or of an object the org lets mix with either (null: a User without a role).
- `packages/org/src/saving/checks/mixed-dml.ts`, `isSetup`: A Group mixes with anything, as a user without a role does (case tests/Tst_MixedDmlCustomSetting; the members of a group do not).
- `packages/org/src/saving/checks/mixed-dml.ts`, `mixedDmlError`: An async job is a transaction of its own: its DML does not mix with what the test did before it ran.
