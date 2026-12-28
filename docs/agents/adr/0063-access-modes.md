# A call's access mode and the running user's permissions are answered by one access view

## Context

Apex runs statements in system or user mode depending on how the call is written and on the calling class's API version, and record sharing depends on the class as well. Several modules need the same answers.

## Decision

Callers ask the access view what the running user may do. It reads the rows once per view and reads the mode and sharing at each question; explicit user mode holds even an administrator to custom field permissions.

## Consequences

Take a new view for each operation, because DML or runAs in between makes an old one stale. Custom permissions and class access are answered from the same held sets.

## In the code

- `packages/org/src/access/access-mode.ts`, `inMode`: Runs `fn` in system mode, which checks no permission of the running user; in explicit user mode (`as user`, WITH USER_MODE, AccessLevel.USER_MODE), where an administrator is held to custom field permissions too (docs/explanation/design/access.md); or as a query WITH SECURITY_ENFORCED, which checks the user's object and field permissions whatever the class's version.
- `packages/org/src/access/access-mode.ts`, `systemByVersion`: Whether a statement that names no mode runs in system mode: the class that holds it has an API version below 67 (case tests/Tst_ApiVersionAccess). Such a statement checks no object or field permission; sharing still applies unless the class is `without sharing`. A class with no known version, the anonymous script and a trigger (whose version is not read) run in the current one.
- `packages/org/src/access/access-mode.ts`, `strictMode`: Whether the call runs in explicit user mode, or inside a `runAs` block, where a call with no mode is checked as user mode (case tests/Tst_AdminUserMode).
- `packages/org/src/access/access-view.ts`, `AccessView.canField`: `explicit`: the caller asks for the user's own access (describe, stripInaccessible), which holds an administrator to custom field permissions too.
- `packages/org/src/access/access-view.ts`, `AccessView.reachesClass`: Whether the user may call the class from outside Apex; undefined when the run cannot know.
- `packages/org/src/access/access-view.ts`, `AccessView.records`: The record access the call is held to, or null when it is checked for none: a System Administrator, and system mode from a class that is `without sharing`. A restricted user's plain query and save is checked as in user mode, in a class of any sharing (case tests/Tst_Sharing).
- `packages/org/src/access/access-view.ts`, `AccessView.recordAccess`: The running user's record access whatever the call's mode or class says (what the platform tells of the user's own access, UserRecordAccess).
- `packages/org/src/access/access-view.ts`, `accessView`: A view of the running user as the rows are now. It reads them once, when first asked, so ask for one per operation and keep it no longer: DML or `runAs` in between needs a new view. The mode and the class's sharing are read at each question.
- `packages/org/src/access/access-view.ts`, `AccessView.recordTypeSets`: A permission set the running user assigns itself gives no record type until the next transaction (cases dml/908, tests/Tst_GrantedRecordType); another user has it at once. The project's `--assign-perms` sets are the running user's alone: another System Administrator does not have them (tests/Tst_GrantedRecordType).
- `packages/org/src/access/permissions/class-access.ts`, `reachesClass`: Whether the user may call the class. Undefined when the run cannot know: the source does not hold the user's profile, and no held set gives the class. Classes a class calls are not checked: only the one that is entered.
- `packages/org/src/access/permissions/custom-permissions.ts`, `nameOf`: The name the org knows a custom permission by: `DeveloperName`, with `Namespace__` in front for a packaged one.
- `packages/org/src/access/permissions/custom-permissions.ts`, `grantsCustomPermission`: Whether a held set grants the custom permission. A muting set lists what it mutes in rows of its own, like a set's grants, and takes it from the members held only through its group (case tests/Tst_MutedAccess).
