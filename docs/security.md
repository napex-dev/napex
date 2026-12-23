# Security: sharing, CRUD and field-level security

A test run checks record sharing and object and field permissions the way the org does, for the users that need it, and from your source. This page says who is checked, what a check reads, and what stops with a Gap (`not implemented`, listed by [`napex gaps`](cli.md#gaps)) instead of a guess. [ADR 0034](adr/0034-object-and-field-permissions-are-checked-in-user-mode.md) to [0038](adr/0038-minimum-access-activity-fields-and-partial-saves-of-an-unreadable-object.md) hold the decisions.

## Who is checked

| Code runs as | What is checked |
| --- | --- |
| The run's own user (a System Administrator by default) | Nothing, for a statement with no mode: your tests pass here as in an org with a default admin. In user mode (`WITH USER_MODE`, `as user`, `AccessLevel.USER_MODE`), with `Security.stripInaccessible` and the describe flags, an administrator needs a field permission for a **custom** field ([ADR 0036](adr/0036-an-administrator-in-user-mode-needs-field-permissions-for-custom-fields.md)); objects and standard fields are open |
| A user in `System.runAs` | **Everything**: a plain query or save is checked as user mode, object, field and record access, in a class of any sharing keyword. A user is restricted unless its profile is System Administrator or a set grants Modify All Data |
| A user with View All Data | Reads every record and object; edits what sharing lets it. View All Data gives no field permission |

`--role`, `--assign-perms` and `--assign-psg` give the run's own user a role and sets (a name your source lacks is skipped). See [configuration](configuration.md).

## Record sharing

A restricted user sees and changes a record when the first of these gives access ([ADR 0035](adr/0035-record-visibility-follows-sharing-for-users-who-are-not-administrators.md)):

1. **Modify All / View All** on the object, or Modify All Data / View All Data.
2. **The object's default access** (organization-wide default). A custom object takes its `<sharingModel>` from your source (`Private`, `Read`, `ReadWrite`, `ControlledByParent`); none means public read/write. A standard object takes the default of a fresh Developer Edition org, unless its `.object-meta.xml` in source says otherwise (Account, Contact, Opportunity, Case, Lead). A Contact with no Account is private to its owner; a Task or Event follows the record it is about.
3. **Ownership**: the owner has all access, and so does anyone in a role above the owner's (your `*.role-meta.xml` hierarchy, or roles a test inserts). Members of an owning queue may edit.
4. **Share rows**, in `<Object>__Share` and `<Object>Share`: manual rows and Apex sharing reasons give read, edit or all to a user, group, role or role and subordinates.
5. **Implicit sharing** on a Private Account: the owner of an Opportunity, Case or Contact of it reads the Account (an `ImplicitParent` row), and the rows of the Account give their users access to its Opportunities, Cases and Contacts at the level of their Opportunity, Case and Contact columns (the owner gets its Contacts at Edit and its Opportunities and Cases at None).
6. **Owner-based sharing rules** of source (`sharingRules/`). A criteria-based rule is read and gives nothing: in a test the org applies none.

Share rows are made as the org makes them: a new record of a Private (or Read) object gets an owner row (`All`, cause `Owner`); a change of owner moves it and drops the manual rows (Apex-reason rows stay); deleting a record removes its rows and undelete brings them back. A manual share at the level of the default is refused (`FIELD_INTEGRITY_EXCEPTION`), and `All` is `INVALID_ACCESS_LEVEL`.

### Sharing keywords and access modes

- A class says `with sharing`, `without sharing`, `inherited sharing` or nothing; the nearest class on the call stack that declares one decides, the script and an undeclared class take the caller's, and the entry point (a test class included) is `with sharing`.
- A restricted user is checked in **user mode** whatever the class says: `without sharing` does not help inside `runAs`.
- `WITH SYSTEM_MODE`, `as system` and `AccessLevel.SYSTEM_MODE` check no permission; record sharing then follows the class (`without sharing` checks none).
- A refused update is `INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY`, a refused delete `INSUFFICIENT_ACCESS_OR_READONLY`, an object the user may not read `Access to entity 'X' denied`.

## Object and field permissions

A restricted user's access comes from its profile and its permission sets ([ADR 0034](adr/0034-object-and-field-permissions-are-checked-in-user-mode.md), [0033](adr/0033-the-users-sites-and-grants-every-org-has-come-from-source-and-built-in-rows.md)):

- **Profiles** of source (`profiles/*.profile-meta.xml`: `objectPermissions`, `fieldPermissions`, user permissions) and the built-in ones: System Administrator, Minimum Access (no grants of its own), Standard User, Contract Manager, Marketing User, Solution Manager and Read Only.
- **Permission sets**, assigned in the run or in the test (`PermissionSetAssignment`). A change inside a test takes effect for the next `runAs`.
- **Permission set groups**: the members count as if assigned. A **muting permission set** of the group takes permissions away from members the user holds only through the group (object and field permissions; muting a user permission has no effect in a test).
- **What is permissioned**: custom objects, the standard sales objects the profiles list, and optional fields. A required field, Name, and Task and Event fields are not field permissions; a standard field is when some set of source grants it.
- **`Security.stripInaccessible`** removes the fields the user may not read, create or update (also those the schema never lets be created or updated), strips parents and child lists the record holds, and lists them in `getRemovedFields`. A removed field reads as not queried. Child records of an object the user may not have are dropped. A root object the user may not have is `NoAccessException`.
- **User mode** (`WITH USER_MODE`, `AccessLevel.USER_MODE`, `as user`): a field the user may not read is `No such column`, an object `sObject type 'X' is not supported`, a field it may not write `fields being inaccessible on Sobject X` (a row error `CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY` in a partial save).
- **Describe**: `isAccessible`, `isCreateable` and `isUpdateable` answer for the running user.

## Testing security in Napex

A user with no grants of its own, and a permission set assigned in the test:

```apex
@IsTest
static void minimumAccessUserNeedsAGrant() {
    Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
    User u = new User(LastName = 'Limited', Alias = 'lim', Email = 'lim@example.com', Username = 'lim@example.com.test',
        ProfileId = p.Id, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
    System.runAs(new User(Id = UserInfo.getUserId())) {
        insert u; // setup and data DML go in a runAs block of the running user
    }
    System.runAs(u) {
        System.assertEquals(false, Schema.SObjectType.Invoice__c.isAccessible());
        try { insert new Invoice__c(); Assert.fail('no access'); } catch (SecurityException e) { Assert.isTrue(e.getMessage().contains('denied')); }
    }
    PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Invoice_Editor']; // a set in your source
    System.runAs(new User(Id = UserInfo.getUserId())) { insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps.Id); }
    System.runAs(u) { insert new Invoice__c(); } // now allowed
}
```

A manual share on a Private object (`u` and `other` are Minimum Access users with the `Invoice_Editor` set, made as above):

```apex
Invoice__c inv = new Invoice__c(Name = 'private');
insert inv; // owned by the running user, whose owner row is made
insert new Invoice__Share(ParentId = inv.Id, UserOrGroupId = u.Id, AccessLevel = 'Read'); // RowCause Manual
System.runAs(u) { System.assertEquals(1, [SELECT COUNT() FROM Invoice__c]); }
inv.OwnerId = other.Id;
update inv; // the owner change drops the manual row
System.runAs(u) { System.assertEquals(0, [SELECT COUNT() FROM Invoice__c]); }
```

User mode on a field without a permission (`Invoice_Editor` grants the object and no field):

```apex
List<Invoice__c> invoices = [SELECT Id, Name, Secret__c FROM Invoice__c]; // as the running user
System.runAs(u) {
    try { Database.query('SELECT Secret__c FROM Invoice__c', AccessLevel.USER_MODE); }
    catch (QueryException e) { Assert.isTrue(e.getMessage().contains('No such column')); }
    SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, invoices);
    System.assert(d.getRemovedFields().get('Invoice__c').contains('Secret__c'));
}
```

Without `runAs`, the default administrator is unrestricted: a test that expects a refusal needs a restricted user as above. A test that fails with `Access to entity` for a user you expected to be open prints a hint to assign sets (`--assign-perms`, `--assign-psg`) or use `runAs`.

## What raises a Gap

The org's behaviour is recorded or it is a Gap ([conformance](conformance.md)); nothing is guessed. Today these stop a run:

- an owner change of a record that has a share row of another cause (Team, Territory, Rule), and a Contact whose default access is `Private` or `Read` (only a Contact controlled by its Account is recorded);
- teams (account, opportunity and case teams), territories, criteria-based rules, external users and the `externalSharingModel`;
- `UserRecordAccess` of a restricted user for `HasTransferAccess`, `HasAllAccess` or `MaxAccessLevel`;
- `stripInaccessible` of a parent record the user may not have;
- a standard object a recorded profile does not list (a Gap naming the profile and the object).

## Recorded, or taken from documentation

| Behaviour | Source | Cases and decisions |
| --- | --- | --- |
| Visibility: defaults, owner, hierarchy, share rows, `with`/`without sharing`, Modify All and View All | Recorded | `tests/Tst_Sharing`, `Tst_SharingWith`, `Tst_SharingRules`; [ADR 0035](adr/0035-record-visibility-follows-sharing-for-users-who-are-not-administrators.md) |
| Share rows of custom and standard objects: owner row, owner change, delete and undelete, manual shares, `UserRecordAccess` | Recorded (default and `private-defaults` org) | `dml/146`, `tests/Tst_ShareRows`, `Tst_ShareAccess`, `Tst_StdShareRows`, `Tst_StdShareRead`; ADR 0035 |
| Implicit parent and child sharing, role hierarchy on standard objects | Recorded | `tests/Tst_StdImplicit` |
| Object and field permissions in user mode, `stripInaccessible`, describe flags | Recorded | `tests/Tst_FieldAccess`, `Tst_UserModeAccess`, `Tst_FieldAccessRelations`; [ADR 0034](adr/0034-object-and-field-permissions-are-checked-in-user-mode.md) |
| Administrator in user mode | Recorded | `tests/Tst_AdminUserMode`; [ADR 0036](adr/0036-an-administrator-in-user-mode-needs-field-permissions-for-custom-fields.md) |
| Permission set groups, muting sets, View All Data, assignments in a test | Recorded | `tests/Tst_PermissionSetKinds` |
| Source profile, Standard User, Minimum Access, Contract Manager, Marketing User, Solution Manager | Recorded | `tests/Tst_CustomProfile`, `Tst_ProfileObjectAccess`, `Tst_MinimumAccessStandard`; [ADR 0038](adr/0038-minimum-access-activity-fields-and-partial-saves-of-an-unreadable-object.md) |
| Read Only profile | **Documentation** (the recorded org has no such profile): it reads what the Standard User reads and changes nothing | [ADR 0032](adr/0032-agents-decide-open-behaviour-questions.md) order 3 |
| Criteria-based sharing rules give nothing inside a test | Recorded | `tests/Tst_SharingRules` |
| The Id prefix of a share row | Own choice: the org's is not recorded | `platform/share.ts` |
