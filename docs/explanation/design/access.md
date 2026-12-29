# Access

What a user may see is in the reference: [Permissions and sharing](../../reference/permissions.md). This page holds the choices behind it.

## Who is held to permissions

The run's own user is a System Administrator, and a statement with no mode checks nothing for them, so suites pass as they do in an org with a default admin. A user in `System.runAs` is checked as in user mode, in a class of any sharing keyword. The recordings show the org doing so.

A class below API version 67 runs statements with no mode in system mode, inside `runAs` too; sharing still applies. A trigger's version is not read.

## An administrator needs field permissions for custom fields

Modify All Data does not grant field-level security: in user mode the org refuses an administrator a custom field that no set grants. A run knows an administrator's field permissions only from an org's own list, which the conformance runs have and a project does not. A project's run therefore leaves the administrator's custom fields open. Holding every administrator to source failed 210 Nebula Logger methods that pass in an org.

## A library under a namespace is a package installed for all users

An install for all users leaves each profile of an internal licence (and Company Communities; not Chatter, portal, partner, guest or Work.com licences) a `FieldPermissions` row for each custom field of the package that takes field permissions: read, and edit unless the field is a formula or a roll-up. Master-detail fields and the fields of custom settings get none. A required field is left out too: that it takes no field permissions is recorded on a field of no package (`describe/183`), and the recorded packages have no required field outside their custom settings. An install for admins only leaves the same rows for the System Administrator and none for the other profiles (cases `packaged/001` and `002`). A custom profile deployed from source after the install has the rows of its licence, and one that names no licence gets the Salesforce licence (`packaged/003`).

Both installs also leave `ObjectPermissions` rows on the package's custom objects, custom settings aside: everything for the System Administrator, read and View All for Analytics Cloud Integration User. No other profile gets one. A field row does not open the object: a user who may not read the object has no access to the field, and updating a row changes what its profile's users may do (`packaged/Tst_PackageFieldAccess`).

A field is a package's when its name has a namespace other than the project's own. Napex takes a `--source <namespace>=<folder>` package as installed for all users: a test of a package's own fields runs as users of other profiles, which have the rows only after such an install. A profile of source that lists a field keeps what it lists. A packaged auto number is a Gap, as is a profile whose licence no recording shows: no recorded package has the one, no recorded org the other.

## A change to the running user's field permissions is a Gap until the next context

What the running user has read of a field stays as it was in the transaction or `runAs` block, whether a test then inserts, raises or takes away a row or an assignment, or rolls the change back; a new `runAs` block sees the rows as they are (`tests/Tst_OwnFieldGrant`, `Tst_OwnFieldRevoke`, `packaged/Tst_PackageFieldAccessAdmin`). What was not read yet follows a new or changed row, but not a changed assignment. Napex does not track what was read: a check of a field whose grant differs from the one the context began with raises a Gap, and one that does not differ, after a rollback for one, answers (`tests/Tst_OwnFieldRollback`).

## One view of the running user's access

Callers ask `accessView(run, caller)`: the run holds the rows and the user, the caller says which class and API version asks. `held-sets.ts` alone turns assignments into the sets a user holds. This was worked out in three places before, and they disagreed. A view lives for one operation, so an assignment made in a test counts at the next question, and a save of many records reads the rows once.

A muting set takes permissions from members the user holds only through that group. Muting a user permission has no effect in a test.

## Sharing is read when asked

Share rows, roles and groups change inside a run, so visibility is worked out once per query, not kept in a table. The nearest class on the call stack that states a sharing keyword decides, and only system mode makes it count for a restricted user.

A criteria-based sharing rule gives nothing in a test: the org recalculates after the transaction. Teams, territories and external users are Gaps.

## Defaults and profiles

A standard object without a `<sharingModel>` in source takes the default of a fresh Developer Edition org. Contract Manager, Marketing User and Solution Manager follow recordings. New access behaviour has a recording, or it stops with a Gap ([Principles](principles.md#recording-or-gap)). A new org has no Read Only profile: it exists only where source defines it.

A user that was never inserted, made with `Profile = new Profile(Name = ...)`, has that profile's permissions. An optional picklist of Task or Event needs a field permission.

An all-or-none save of an object the user may not read throws; a partial save gives the row an error.

## Record sharing, in full

A restricted user sees and changes a record when the first of these gives access:

1. **Modify All / View All** on the object, or Modify All Data / View All Data.
2. **The object's default access** (organization-wide default). A custom object takes its `<sharingModel>` from your source (`Private`, `Read`, `ReadWrite`, `ControlledByParent`); none means public read/write. A standard object takes the default of a fresh Developer Edition org, unless its `.object-meta.xml` in source says otherwise (Account, Contact, Opportunity, Case, Lead). A Contact with no Account is private to its owner; a Task or Event follows the record it is about.
3. **Ownership**: the owner has all access, and so does anyone in a role above the owner's (your `*.role-meta.xml` hierarchy, or roles a test inserts). Members of an owning queue may edit.
4. **Share rows**, in `<Object>__Share` and `<Object>Share`: manual rows and Apex sharing reasons give read, edit or all to a user, group, role or role and subordinates.
5. **Implicit sharing** on a Private Account: the owner of an Opportunity, Case or Contact of it reads the Account (an `ImplicitParent` row), and the rows of the Account give their users access to its Opportunities, Cases and Contacts at the level of their Opportunity, Case and Contact columns (the owner gets its Contacts at Edit and its Opportunities and Cases at None).
6. **Owner-based sharing rules** of source (`sharingRules/`). A criteria-based rule is read and gives nothing: in a test the org applies none.

Share rows are made as the org makes them: a new record of a Private (or Read) object gets an owner row (`All`, cause `Owner`); a change of owner moves it and drops the manual rows (Apex-reason rows stay), also on a custom object that is Public Read/Write inside only, which has no owner row; deleting a record removes its rows and undelete brings them back. A manual share at the level of the default is refused (`FIELD_INTEGRITY_EXCEPTION`), and `All` is `INVALID_ACCESS_LEVEL`.

### Files

A `ContentDocument` and its `ContentVersion` records take none of the rules above but Modify All Data and View All Data. The role hierarchy, share rows and sharing rules say nothing about a file.

- The owner of the document reads, updates and deletes it.
- A `ContentDocumentLink` shares it with the user it names, with everyone when it names the organization, and with whoever may see the record it names: `V` reads, `C` (to a user) updates too. Neither deletes. `View All Data` only reads.
- A query of `ContentDocumentLink` returns a link when the user sees what it links to, whether or not the user sees the file.
- A refused update is `INSUFFICIENT_ACCESS_OR_READONLY` for a user who may read the file, and the cross-reference refusal for one who may not (a `ContentVersion` in system mode: the first).
- `FirstPublishLocationId` cannot name another user, or a record the user may not read. Nobody deletes a `ContentVersion`, and nobody inserts a link of type `I`.

A link to a group or a library, a `C` link to anything but a user, a linked record the user may see and whose object the user may not read, and `UserRecordAccess` of a file are Gaps.

### Sharing keywords and access modes

- A class says `with sharing`, `without sharing`, `inherited sharing` or nothing; the nearest class on the call stack that declares one decides, the script and an undeclared class take the caller's, and the entry point (a test class included) is `with sharing`.
- A restricted user is checked in **user mode** whatever the class says: `without sharing` does not help inside `runAs`.
- `WITH SYSTEM_MODE`, `as system` and `AccessLevel.SYSTEM_MODE` check no permission; record sharing then follows the class (`without sharing` checks none).
- A refused update is `INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY`, a refused delete `INSUFFICIENT_ACCESS_OR_READONLY`, an object the user may not read `Access to entity 'X' denied`.

## Object and field permissions, in full

A restricted user's access comes from its profile and its permission sets):

- **Profiles** of source (`profiles/*.profile-meta.xml`: `objectPermissions`, `fieldPermissions`, user permissions) and the built-in ones: System Administrator, Minimum Access (no grants of its own), Standard User, Contract Manager, Marketing User and Solution Manager.
- **Permission sets**, assigned in the run or in the test (`PermissionSetAssignment`). A change inside a test takes effect for the next `runAs`.
- **Permission set groups**: the members count as if assigned. A **muting permission set** of the group takes permissions away from members the user holds only through the group (object and field permissions; muting a user permission has no effect in a test).
- **What is permissioned**: custom objects, the standard sales objects the profiles list, and optional fields. A required field, Name, and Task and Event fields are not field permissions; a standard field is when some set of source grants it.
- **`Security.stripInaccessible`** removes the fields the user may not read, create or update (also those the schema never lets be created or updated), strips parents and child lists the record holds, and lists them in `getRemovedFields`. A removed field reads as not queried. Child records of an object the user may not have are dropped. A root object the user may not have is `NoAccessException`.
- **User mode** (`WITH USER_MODE`, `AccessLevel.USER_MODE`, `as user`): a field the user may not read is `No such column`, an object `sObject type 'X' is not supported`, a field it may not write `fields being inaccessible on Sobject X` (a row error `CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY` in a partial save).
- **Describe**: `isAccessible`, `isCreateable` and `isUpdateable` answer for the running user.

## What each rule is based on

| Behaviour | Source | Cases and decisions |
| --- | --- | --- |
| Visibility: defaults, owner, hierarchy, share rows, `with`/`without sharing`, Modify All and View All | Recorded | `tests/Tst_Sharing`, `Tst_SharingWith`, `Tst_SharingRules` |
| Share rows of custom and standard objects: owner row, owner change, delete and undelete, manual shares, `UserRecordAccess` | Recorded (default and `private-defaults` org) | `dml/146`, `tests/Tst_ShareRows`, `Tst_ShareAccess`, `Tst_StdShareRows`, `Tst_StdShareRead`; docs/explanation/design/access.md |
| Files: owner, links, View All Data, publish location, delete of a version | Recorded | `tests/Tst_FileAccess` |
| Implicit parent and child sharing, role hierarchy on standard objects | Recorded | `tests/Tst_StdImplicit` |
| Object and field permissions in user mode, `stripInaccessible`, describe flags | Recorded | `tests/Tst_FieldAccess`, `Tst_UserModeAccess`, `Tst_FieldAccessRelations` |
| Administrator in user mode | Recorded | `tests/Tst_AdminUserMode` |
| Permission set groups, muting sets, View All Data, assignments in a test | Recorded | `tests/Tst_PermissionSetKinds` |
| Source profile, Standard User, Minimum Access, Contract Manager, Marketing User, Solution Manager | Recorded | `tests/Tst_CustomProfile`, `Tst_ProfileObjectAccess`, `Tst_MinimumAccessStandard` |
| A new org has no Read Only profile | Recorded | `soql/498` |
| Criteria-based sharing rules give nothing inside a test | Recorded | `tests/Tst_SharingRules` |
| Share rows: Id prefix, a repeated share, owner rows | tests/Tst_ShareRepeat, tests/Tst_StdShareRepeat: a repeated share keeps its Id and takes the later level | `objects/share.ts` |
