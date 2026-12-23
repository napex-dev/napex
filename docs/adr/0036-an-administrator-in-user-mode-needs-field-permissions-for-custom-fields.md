# An administrator in user mode needs field permissions for custom fields

Decided by the recording tests/Tst_AdminUserMode (scratch org `sandbar-conformance-sb`, docs/adr/0032 order 1), which amends docs/adr/0034. That record said a System Administrator sees everything even in user mode. The org says otherwise for custom fields.

The recording is a System Administrator user with no permission set, in `runAs`:

- **Objects are open.** Modify All Data gives the administrator the custom object `Sb_Flow__c` and the standard objects: queries, insert, update and delete all work, in user mode too.
- **Standard fields are open.** Account and Contact queries, DML and `Security.stripInaccessible` in user mode remove and refuse nothing.
- **A custom field with no field permission is not the administrator's.** Modify All Data does not grant field-level security. `SELECT Note__c ... WITH USER_MODE` and `Database.query(..., AccessLevel.USER_MODE)` fail with `No such column 'Note__c'`; `insert as user` and `update as user` setting it fail with `fields being inaccessible on Sobject Sb_Flow__c`; `stripInaccessible` removes it; `isAccessible` and `isUpdateable` are false. A statement that leaves the field out works.
- **Plain statements inside `runAs` are checked as user mode** (as for every `runAs` user in docs/adr/0035). The run's own user, outside `runAs`, is not: the Nebula Logger, SOQL Lib and DML Lib suites pass in an org with their default administrator, so a call with no mode checks nothing for that user. Only an explicit user mode (`WITH USER_MODE`, `as user`, `AccessLevel.USER_MODE`), `stripInaccessible` and the describe flags check it.

Where the run learns the administrator's field permissions:

- **Only from the org's own list.** An org-data export (the conformance runs) gives the System Administrator profile its permission set and every FieldPermissions row the org has, so a field with none is known to be closed. Source does not: a retrieved `Admin.profile-meta.xml` names only the fields retrieved with it, and source makes no set for the Admin profile (docs/adr/0034). A run with no export therefore leaves the administrator's custom fields open, in user mode and inside `runAs` too. Real suites settle it: Nebula Logger's tests save their custom fields in a `runAs` of the run's own user and pass in an org, and an org's Admin profile can grant a field that its retrieved source leaves out.

What changed in the model:

- Where the org's list gives the administrator's profile a set, that set and the administrator's assigned permission sets and groups decide its custom fields (`--assign-perms`, `--assign-psg`, and `apexTestAccess.permissionSets` of sfdx-project.json as the default of `--assign-perms`, which is a judgment: Salesforce documents the key for the tests of a package version's creation, not for a test run; a name the source lacks is skipped). The conformance runs give the running user the grants of `Sb_Conformance` from source, which the export does not list.
- A non-administrator running user is held to its sets as before (docs/adr/0034).
- After a run in which a test failed with an access-denied message, a hint is printed once: assign the sets with `--assign-perms` or `--assign-psg`, name them in `apexTestAccess.permissionSets`, or use `System.runAs`.

## Considered options

- **Keep the administrator unrestricted.** Rejected: the recording refuses the field.
- **Hold the administrator to custom field permissions in every run.** Rejected: with no export the run does not know them, and holding an administrator whose profile grants the field failed methods of Nebula Logger, among others, that pass in an org.
- **Check an administrator's calls with no mode too.** Rejected: it fails the suites' tests that pass in the org (Nebula Logger fell by 210 methods before the rule above).

## Consequences

- A source-first run never refuses an administrator a custom field: a test that the org fails only because its Admin profile lacks a field permission passes locally. Only a recording (an export) shows that refusal.
- docs/adr/0034's line that the System Administrator sees everything is replaced by the rules above; the rest of 0034 stands.
