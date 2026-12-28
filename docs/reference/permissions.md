# Permissions and sharing

Napex checks sharing and permissions as the org does, from the profiles, permission sets and sharing rules in your source.

## Who is checked

| Code runs as | What is checked |
| --- | --- |
| The default user, a System Administrator | Nothing is refused, in user mode either |
| A user in `System.runAs` | Everything: objects, fields and records |

A test that expects a refusal therefore needs `System.runAs`: see [Test permissions](../how-to/test-permissions.md). [`--assign-perms` and `--role`](configuration.md#the-running-user) change the default user.

## Who sees a record

In `System.runAs`, a user gets a record from any of these:

1. View All or Modify All, on the object or on all data.
2. The object's default access, from `<sharingModel>` in your source.
3. Owning it, or a role above the owner.
4. A share row, such as `Invoice__Share`.
5. An owner-based sharing rule.
6. A related account, opportunity, case or contact.

Criteria-based sharing rules give nothing in a test. The org behaves the same.

## Who sees a file

A file does not follow the list above. In `System.runAs`, a user reads it as its owner, through a `ContentDocumentLink` to themselves, the organization or a record they see, or with View All Data. Only the owner and Modify All Data delete it.

## Objects and fields

Access comes from the user's profile, permission sets and permission set groups, less what a muting permission set takes away.

`WITH USER_MODE`, `as user`, `AccessLevel.USER_MODE`, `Security.stripInaccessible` and the describe methods all follow it. Inside `runAs`, `without sharing` does not open a record. `WITH SYSTEM_MODE` does.

## What raises a Gap

- Account, opportunity and case teams.
- A file shared with a group or a library, and `UserRecordAccess` of a file.
- Territories, external users and `externalSharingModel`.
- The permissions of the Read Only profile.
- The owner share row of a standard object with a private or read default, other than Account, Lead, Case and Opportunity.
- `Case.BusinessHoursId` of a new Case, when the run has a default business hours and the value is read.
- Transfer of a Task or an Event, of a record owned by a queue, and by a user with a transfer permission.
- A new owner for a record that is shared through a team, territory or rule.
- A Contact whose default access is `Private` or `Read`.
- `stripInaccessible` on a parent record the user may not read.
- A standard object that one of Salesforce's standard profiles is not recorded for.

[Access design](../explanation/design/access.md) has the rules in full, and what each is based on.
