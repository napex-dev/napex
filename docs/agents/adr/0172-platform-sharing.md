# Share rows are maintained by the platform layer after the write

## Context

Custom and standard objects with Private or Read access have share tables that follow ownership.

## Decision

Owner rows are added and moved after the write, manual shares are checked against the object's default access, and Account implicit parent rows are kept in step with child ownership.

## Consequences

Delete and undelete need no plan of their own because the rows follow their parent.

## In the code

- `packages/org/src/saving/objects/share.ts`, `trivialDefault`: The default level that makes a share row trivial, if one does (cases tests/Tst_TrivialShares, dml/358). A user inside the org has the internal default; a group, a role or everyone inside is held against the external default too, so a Private one (the org's when the source names none) leaves nothing trivial.
- `packages/org/src/saving/objects/share.ts`, `prepareShare`: A share for the same record, user or group and row cause as a stored one, or as one earlier in the same statement, succeeds with the same Id and leaves the later level, also when it is the lower one (tests/Tst_ShareRepeat, tests/Tst_StdShareRepeat).
- `packages/org/src/access/sharing/former-owners.ts`: The former owner of a Case who gave it away in the same transaction can still delete it, though UserRecordAccess says no; an Account's cannot (tests/Tst_ReadWriteTransfer).
- `packages/org/src/saving/objects/share.ts`, `refuseShare`: AccessLevel All, a level the default already gives, and a row for the record's owner, are refused, in that order.
- `packages/org/src/saving/objects/share.ts`, `refuseShare.manual`: Only a Manual row for the owner is refused; one with an Apex sharing reason is kept (case dml/333).
- `packages/org/src/saving/objects/share.ts`, `moveOwnerShare`: A record that changes owner moves its owner row to the new owner (case tests/Tst_Sharing, hierarchy: the old owner no longer sees it), drops its manual shares and keeps those of an Apex sharing reason (case tests/Tst_ShareRows).
- `packages/org/src/saving/objects/share.ts`, `isSharedOutsideOnly`: An object that is Public Read/Write inside and not outside has a `__Share` table and no owner rows, so only the owner change is added to its saves: Manual rows go, rows of an Apex sharing reason stay (case tests/Tst_ReadWriteShareRows).
- `packages/org/src/saving/objects/standard-share.ts`, `withOwnerShare`: The plan with the share rows of the object's records kept after the write. Delete and undelete need none: the rows follow their parent.
- `packages/org/src/saving/objects/standard-share.ts`, `syncImplicitParents`: The ImplicitParent rows of an Account: one for each user who owns an Opportunity, a Case or a Contact of it and is not its owner, Read and None for the rest, and no other (case tests/Tst_StdImplicit: the row goes with the last such record or owner).
