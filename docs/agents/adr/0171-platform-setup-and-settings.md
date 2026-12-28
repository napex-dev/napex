# Setup records and hierarchy custom settings are filled and refused by their own save plans

## Context

Saving a role, user, group or hierarchy setting makes other rows and applies platform defaults.

## Decision

The save plans create role groups and profile assignments, fill names and defaults on the trigger copy, and refuse what the org locks.

## Consequences

Values the org generates itself, such as nickname digits, are derived from the username so that reruns agree.

## In the code

- `packages/org/src/saving/objects/hierarchy-settings.ts`, `isHierarchy`: A hierarchy setting has an owner and an optional Name; a list setting's Name is its key (as settings.ts tells them apart).
- `packages/org/src/saving/objects/hierarchy-settings.ts`, `nameOf`: The Name the org gives a row, whatever it set (case order/009): the first 15 characters of its Id for the organization's row, "\<label> (User)" for a user's, "\<label> (Profile)" for a profile's (case settings/015).
- `packages/org/src/saving/objects/hierarchy-settings.ts`, `fillOwner`: A new row without a SetupOwnerId is saved as the organization's, and gets its Name. The caller's record keeps null: only the trigger copy is filled.
- `packages/org/src/saving/objects/hierarchy-settings.ts`, `fillOwner.id`: The Name is made from the Id, so the Id the write stores is chosen here.
- `packages/org/src/saving/objects/setup-objects.ts`, `makeRoleGroups`: The groups of a saved role: Role, RoleAndSubordinates and RoleAndSubordinatesInternal, carrying the role's DeveloperName and no Name (cases sobjects/101, 102). They are saved with a plan of their own, in one list per role, as the org does (case order/007).
- `packages/org/src/saving/objects/setup-objects.ts`, `followRoleGroups`: A copy: the loop updates the rows it iterates.
- `packages/org/src/saving/objects/setup-objects.ts`, `fillGroup`: A group given no Type is a public group; one given null is refused (case dml/505).
- `packages/org/src/saving/objects/setup-objects.ts`, `refuseRoleGroupDelete`: The refusal of a delete of a role's Group: before any trigger, as a system validation (cases sobjects/105, order/001).
- `packages/org/src/saving/objects/setup-objects.ts`, `settleGroupMember`: A GroupMember that repeats a member of its group is accepted and adds no row (case sobjects/106): it is stored deleted.
- `packages/org/src/saving/objects/setup-objects.ts`, `nicknameDigits`: The 20 digits of a CommunityNickname: the org's are its own; these follow the username, so a rerun gives the same.
- `packages/org/src/saving/objects/setup-objects.ts`, `fillUser`: A user saved without a CommunityNickname gets "User" and 20 digits (cases order/007, tests/Tst_SetupUsers). One saved without IsActive is active, and its UserType follows its profile (cases tests/Tst_UserDefaults, Tst_UserTypes: read back; the saved record in memory stays as it was).
- `packages/org/src/saving/objects/setup-objects.ts`, `fillUser`: The parent records live on the caller's record: the copy the triggers and the save work on carries fields only.
- `packages/org/src/saving/objects/setup-objects.ts`, `fillUser.named`: `Profile = new Profile(Name = 'Standard User')` names the profile: the org saves the user with that profile's Id (case tests/Tst_RunAsProfileName).
