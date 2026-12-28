# Record visibility is computed from default access, ownership, the role hierarchy, share rows and rules

## Context

A user who is not an administrator sees and changes only some records, and the org has special cases for implicit and parent-controlled access.

## Decision

One Visibility object computes a level per record and is shared by queries, saves and UserRecordAccess.

## Consequences

The special cases are recorded org behaviour and cannot be derived from the sharing model alone.

## In the code

- `packages/org/src/access/permissions/save-refusals.ts`, `recordRefusal`: What a user without access to a record gets when they save it (cases tests/Tst_Sharing): an update needs edit access, a delete all of it, and an undelete is for the user who deleted the record or one with Modify All. A new record is never refused.
- `packages/org/src/access/sharing/sharing.ts`, `Visibility`: What one user may do with stored records. `undelete`: the user deleted the record, or has Modify All on it.
- `packages/org/src/access/sharing/sharing.ts`, `Audience`: Who a share row's principal stands for: the users, and those of them whose superiors in the hierarchy have the access too (a user's do; a public group's only when it includes bosses).
- `packages/org/src/access/sharing/sharing.ts`, `audienceOf`: A user in a group has their bosses only when the group includes them; a group in a group brings its own.
- `packages/org/src/access/sharing/sharing.ts`, `modelOf`: The object's default access: its source's model, else the one the org records for a standard object; an object with neither is open to all (setup objects, the `__Share` tables).
- `packages/org/src/access/sharing/sharing.ts`, `Visibility.ruled`: What an owner-based sharing rule of source gives: records owned by the users it names go to what it is shared to. Criteria-based rules give nothing inside a test (case tests/Tst_SharingRules).
- `packages/org/src/access/sharing/sharing.ts`, `Visibility.level`: A contact with no account is private to its owner; a task or event follows the record it is about (cases tests/Tst_SharingWith).
- `packages/org/src/access/sharing/sharing.ts`, `Visibility.level`: The owner and those above them in the hierarchy have all of it; the members of an owning queue may edit.
- `packages/org/src/access/sharing/sharing.ts`, `Visibility.accountGrant`: What the share rows of a Private Account give on its Opportunities, Cases and Contacts: each row has a level for each of them (the owner row: Opportunity None, Case None, Contact Edit; a manual share its own), and a user it reaches has it on the Account's children (case tests/Tst_StdImplicit).
- `packages/org/src/access/sharing/sharing.ts`, `Visibility.parentLevel`: A detail of a public read/write master is anyone's to delete: its access is Controlled by Parent, which asks for edit of the master.
- `packages/org/src/querying/views/user-record-access.ts`, `accessRows`: The rows a query sees: one for each RecordId it asks for, whether or not the record exists (a deleted or unknown one has its row too). The filter is UserId = the running user, RecordId = or IN, and Has*Access = TRUE. A row of another user, or a filter by Has*Access = FALSE (which the org refuses), is a gap: no permissions of a user but the running one are known.
- `packages/org/src/access/access-view.ts`, `AccessView.recordAccess`: The grants of an administrator, who may do anything with any record. Nobody deletes a user or a profile, and a user is not transferred.
- `packages/org/src/access/sharing/sharing.ts`, `Visibility.grants`: The grants of a user who is not an administrator: what the record's sharing gives, cut to the object permissions (cases tests/Tst_ShareAccess, Tst_RecordAccessLevels). Full sharing access, which gives delete, gives transfer and all with the Edit permission alone. A deleted record gives none. A record the run does not hold is unrecorded: a gap (Gap `UserRecordAccess of a record the run does not hold, for a user who is not an administrator`).
