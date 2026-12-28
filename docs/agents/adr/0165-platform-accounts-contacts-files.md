# Records the platform creates alongside an Account, Contact or ContentVersion are saved by their own plans

## Context

Person accounts, contact relations and content documents create further records, some with triggers and some without.

## Decision

Each created record has its own plan that states which triggers run and whether it counts as DML.

## Consequences

A ContentDocument is made before the version is refused for having no file, and a person contact runs no Contact trigger.

## In the code

- `packages/org/src/saving/objects/accounts.ts`, `fillKind`: A row's kind is filled for the before triggers to see: IsPersonAccount and the record type (case person/001, person/002). The caller's record does not get them. It runs before the before-save flows, as whichever of the two phases comes first fills the defaults of that record type (default-fields.ts).
- `packages/org/src/saving/objects/accounts.ts`, `copyRows`: The person contact is written as it is made: no Contact trigger (case person/001). Its trigger copy is the record itself.
- `packages/org/src/saving/objects/accounts.ts`, `changePlan`: The standard plan for a business account, a Gap for a person one: the probe records the Account's phases in the person-accounts variant.
- `packages/org/src/saving/objects/contact.ts`, `refuseUnlink`: An Account removed from a Contact that has other relations is refused before anything is saved (case contacts/001, part 6). With no other relation the org's answer is not recorded (Gap `a Contact whose AccountId is removed, with no other AccountContactRelation (not recorded)`).
- `packages/org/src/saving/objects/contact.ts`, `moveRelation`: A changed Account: the direct relation to the old Account becomes indirect first (its update triggers run), then the new Account's relation becomes direct, updated when the Contact had one and inserted when not (case contacts/001, parts 2 and 5).
- `packages/org/src/saving/objects/contact.ts`, `dropRelations`: A deleted Contact's relations are deleted with it, and run no triggers (case contacts/001, part 7).
- `packages/org/src/saving/objects/content-version.ts`, `fillForTriggers`: Before triggers see a ContentSize of 0, not null, and nothing else of what the org fills (case order/004).
- `packages/org/src/saving/objects/content-version.ts`, `createDocument`: A version with no ContentDocumentId makes its document now, with the document's own plan (its insert triggers run, one row at a time), and is then refused when it has no path: the document was made first (case order/004). Before triggers saw no ContentDocumentId; the required check sees one. A version of a document that is not there is not recorded (Gap `a ContentVersion of <Id>, a ContentDocument that is not there`).
- `packages/org/src/saving/objects/content-version.ts`, `createDocument`: The first publish location is the record the file is published to, the owner when none is named (case dml/140). Another user, or a record the user may not read, is refused (case tests/Tst_FileAccess).
- `packages/org/src/saving/objects/content-version.ts`, `refuseOrFillTitle`: A version with no Title takes it from its PathOnClient, so the required check does not miss it. With neither, the org refuses it with two errors: Title required, and INVALID_ARGUMENT_TYPE (case dml/156). Returns whether the row was refused.
- `packages/org/src/saving/objects/content-version.ts`, `refuseNoFile`: The refusals of a version's file, after the checks: with no file path (case dml/126; the document was made before, case order/004), whatever its data; with a path and no VersionData, as a missing required field, though the describe says it may be null (cases dml/100, dml/156).
- `packages/org/src/saving/objects/content-version.ts`, `linkAndFollow`: Once the version is stored: a new document gets its owner's link, and the document follows this version, with its own update plan, before the version's after triggers (case order/004). The document's Title, size and file type follow the latest version (case dml/120).
- `packages/org/src/saving/objects/content-version.ts`, `linkAndFollow.location`: A file published to a record is shared with it: ShareType V, the record's viewers (case dml/140).
- `packages/org/src/saving/objects/content-version.ts`, `showSentData`: An update's triggers see the VersionData this transaction sent, none for a version it sent none for, and never what is stored (case order/057).
- `packages/org/src/saving/objects/content-version.ts`, `keepData`: An update accepts VersionData and keeps the stored bytes; the after triggers still see the bytes sent, though a query gives the stored ones (cases order/057, dml/1181).
- `packages/org/src/saving/objects/content-version.ts`, `refuseUpdate`: An earlier version is refused after its before triggers, in front of the refusals that follow; a trigger's addError leaves only its own (cases order/057, dml/1180).
- `packages/org/src/saving/objects/content-version.ts`, `followUpdate`: Every successful update saves the document, so its update triggers run when nothing changed (case order/057).
- `packages/org/src/saving/objects/content-version.ts`, `load`: Trigger.old of a document a version saves is not the stored row but the document as the request first loaded it, at its insert or its first update, a direct one included; a query does not load it (cases order/058, tests/Tst_ContentDocumentOld).
- `packages/org/src/saving/objects/content-version.ts`, `firstLoaded`: The Title, Description and sharing fields are those of the version then latest, so an update of that version shows them as already new (case order/058).
- `packages/org/src/records/run/org-run.ts`, `entityCache`: The documents loaded and the VersionData sent are kept from @testSetup through the test method and its jobs, go back to what they were at a refusal or a rollback, and start empty in another transaction (cases order/057, order/058, tests/Tst_ContentDocumentOld).
