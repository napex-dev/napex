# Object and field permissions are checked in user mode

Decided by the order in docs/adr/0032 (Salesforce documents that user mode respects the running user's object permissions and field-level security, in every clause of a SOQL statement) and the decision on #274.

- **Source of access.** The running user's profile (the permission set a source profile makes), the permission sets assigned to the user, and the sets of an assigned permission set group (docs/adr/0033). `ObjectPermissions` and `FieldPermissions` rows come from the source's `*.profile-meta.xml` and `*.permissionset-meta.xml`; the run reads them as the rows the org has.
- **Who is restricted.** A user whose profile is System Administrator, or whose sets grant Modify All Data, sees everything: the default running user is unrestricted. A Minimum Access profile has no grant of its own. Any other profile is restricted only when source defines it.
- **Where it is checked.** `WITH USER_MODE` and `AccessLevel.USER_MODE` queries and DML, `WITH SECURITY_ENFORCED`, `Security.stripInaccessible` and `SObjectAccessDecision`, the describe `isAccessible`, `isCreateable` and `isUpdateable` of the running user, and SOSL with `WITH USER_MODE`. `WITH SYSTEM_MODE`, `as system` and `AccessLevel.SYSTEM_MODE` check nothing. A statement or call with no mode is checked as the recordings show (cases tests/Tst_FieldAccess, Tst_UserModeAccess, Tst_DmlAccess, Tst_SoslAccess, Tst_AccessLevelDatabase).
- **What is permissioned.** A custom object, and the standard sales objects the profiles list. A custom field that is optional (or a checkbox) is a field permission; a standard field is one when some set of source grants it, or when source grants other fields of the same object and the field is optional (Account.Industry beside a granted Account.Type). Setup objects, Task and Event, and required fields are not checked.
- **Messages.** A refused object reads `Access to entity 'X' denied`; a field the user may not read is not a column (`No such column`), as in the recordings.
- **Not here.** Record visibility (sharing: `with sharing`, owd, role hierarchy, share rows) is docs/adr/0035.

## Addendum: groups, muting, related records and the strip (cases tests/Tst_PermissionSetKinds, Tst_FieldAccessRelations)

- **A permission set group** gives its member sets, as if each were assigned. **A muting set** in the group takes permissions away from the members the user holds only through that group: what a muting set lists is muted (`allowCreate` true mutes create; a field with `editable` true and `readable` false mutes edit alone). A member the user also holds directly or through another group is not muted. A source group names its muting sets in `<mutingPermissionSets>`, their files are `*.mutingpermissionset-meta.xml`.
- **View All Data** reads every object with no object permission, and gives no field permission: a custom field with none stays closed (`isAccessible` false, `No such column` in user mode).
- **A required custom field** is always the user's, whatever the sets say; an optional one of the same object needs its permission.
- **`Security.stripInaccessible`** never refuses a queried row: a field it removes is one the copy no longer has queried, so reading it throws. For CREATABLE and UPDATABLE it also removes the fields the schema does not let be created or updated (a master-detail field that cannot be moved), for UPSERTABLE those it lets neither. It strips the parent records and the child lists a record holds by their own objects, and `getRemovedFields` lists them by object; the lookup a child subquery adds to its rows is neither kept nor reported.
- **`WITH USER_MODE` through a relationship** is refused for a parent field with no permission (`No such column` on the parent's entity), and for a child subquery field likewise.
- **`Database.insert/update/upsert(..., AccessLevel.USER_MODE)`** of a read only field fails with `fields being inaccessible on Sobject X`, a row error `CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY` for a partial save.
- **A permission set assignment** made or deleted in a test takes effect for the next `runAs`.
- **Built-in profiles** (case tests/Tst_ProfileObjectAccess): Contract Manager and Marketing User grant what the Standard User does on every object the case lists; Solution Manager also creates, edits and deletes Solution. The recording org has no Read Only profile, so its grants are not recorded: it reads what the Standard User may change and changes nothing (docs/adr/0032 order 3, for NPSP's CRLP_RecalculateBTN_TEST), and the run has a Read Only profile row.
- **A custom profile of source** (case tests/Tst_CustomProfile: `Sb_Custom`) is held to its `objectPermissions` and `fieldPermissions` like a permission set's; a field no permission decides (Account.Name) follows its object: not creatable or updatable on a read only profile. A permission set assigned beside it adds to it.
- **`stripInaccessible` of related records**: the child records of an object the user may not have are dropped and the list stays, empty, with nothing reported removed; a root object the user may not have is `NoAccessException` (case tests/Tst_FieldAccessRelations). A parent the user may not have is unrecorded (the master-detail dependency keeps a child set from reading its child without its parent): a Gap.
- **Muting a user permission** has no effect on the user in a test: a group with Sb_ShareViewAllData and a muting set of View All Data (with the permissions that depend on it) still reads every object (case tests/Tst_PermissionSetKinds, viewAllDataMuted). The run ignores muted user permissions.

## Addendum: the class's API version decides the default mode (case tests/Tst_ApiVersionAccess)

The recordings above were made with classes of API 68. A statement that names no mode (SOQL, SOSL, DML, the Database methods without an AccessLevel) runs in user mode only in a class of API 67 or above. In a class below 67 it runs in system mode, inside `runAs` too: no object or field permission is checked, while sharing still applies unless the class is `without sharing`. `WITH USER_MODE`, `as user`, `AccessLevel.USER_MODE`, `WITH SECURITY_ENFORCED`, `stripInaccessible` and the describe flags ask for the user's permissions whatever the version. A trigger's own statements are checked as the current version's: its version is not read.

## Considered options

- **Check permissions in every query and DML.** Rejected: the org checks them only in user mode, and system mode is what Apex runs in.
- **Read grants from an org export only.** Rejected: a source-first run (docs/adr/0029) has no export; the source is the contract.

## Consequences

- A test that runs as a restricted user and queries or saves in user mode now sees the access errors the org shows.
- A grant the source does not list gives no access to a restricted user, so a profile the source leaves out stays unrestricted rather than guessed.
