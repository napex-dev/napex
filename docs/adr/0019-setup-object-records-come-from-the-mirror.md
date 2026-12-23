# Setup object records come from the mirror

In the org, a test method without `SeeAllData` still sees the **setup objects**: OrgWideEmailAddress, EmailTemplate, User, Profile, Group, UserRole, PermissionSet, Organization, ApexClass and others. Probed in the scratch org with a count query per object in a test without SeeAllData: the query succeeds and returns the org's own rows (EmailTemplate 1, Profile 38, User 7, PermissionSet 95, Group 1, UserRole 18, ListView 419, ApexClass 87, Folder 5, Organization 1). Network and CurrencyType are not queryable there. Data objects (Account, Contact) are empty. Code that mails an org-wide address needs those rows, and seed files (docs/adr/0014) reach only `SeeAllData=true` tests.

- `napex org mock --from-org` also reads the records of a fixed list, `SETUP_OBJECTS` in `packages/mirror/src/format.ts`, and writes them to `records/<Object>.json` in the mirror, each row a field API name and the REST value. The mirror is gitignored for a private org (docs/adr/0003), so the records stay out of git. The index lists them under `records`. Hidden fields and address/location fields are left out of the query.
- `createRuntime({ setupData })` holds them. Every run sees them: anonymous Apex, tests with and without `SeeAllData`. A seed record with the same Id replaces one. Each method starts from a fresh copy, so DML on them does not reach the next method (`readSetupRecords` in stdlib types the rows by the describe and leaves out date, time, address and base64 columns, as seed files do).
- DML-inserted rows coexist with them: a count after an insert is the org's rows plus the new one (cases/tests/Tst_SetupObjects).
- The list is OrgWideEmailAddress, EmailTemplate, Profile, Organization, UserRole, Group, PermissionSet and User (tests look up `Profile` by name and insert Users). User rows carry personal data, so they stay in the gitignored mirror; the conformance mirror keeps only Profile (Id, Name, UserType), UserRole and the running user's own row (the address replaced by `user@example.com`, the profile pointed at the System Administrator row of Profile.json), which backs the UserInfo getters outside `runAs`. Add an object when a project's code needs its rows, after checking in the scratch org that a test sees it.

## Considered options

- **Seed CSV files for these objects.** The user would export them by hand and they would only reach SeeAllData tests unless the rule changed; the mirror already reads the org and is private.
- **Read every setup object.** User and Profile rows carry personal data and are large; a project that needs them can extend the list.
- **Records in `OrgTypes`.** It would change the type checker's interface for a runtime-only concern.

## Consequences

- A mirror built before this change has no records; org-wide address and email template lookups find nothing until `napex org mock` is run again. The mirror format stays 3: `records` is an optional addition.
- The conformance mirror holds the scratch org's records (`packages/conformance/mirror/records`), one email template and no org-wide addresses.
- `packages/conformance/mirror/records/Organization.json` is hand-written, a stand-in with only `Id` and `TimeZoneSidKey` taken from the recording, until an `org mock` rebuild replaces it with the org's row. Organization is in `SETUP_OBJECTS`, so the rebuild overwrites it; no other case reads the file.
- The describe lists `TemplateStyle` as required and non-defaulted. Whether the org accepts an insert without it is not recorded; the case sets it.
- The records are a snapshot of the org at mirror time, as the schema is.
- The describe lists `UserRole.OpportunityAccessForAccountOwner` and `User.CommunityNickname` as required and non-defaulted, yet the org accepts an insert without them and fills them (cases tests/Tst_SetupRoles, Tst_SetupUsers). `FILLED_BY_THE_ORG` in `packages/stdlib/src/database.ts` skips them in the required check; the value the org fills is not modelled, so a read finds null.
- CronTrigger and AsyncApexJob rows of scheduled jobs are not setup records here.
- CustomPermission, PermissionSetAssignment and SetupEntityAccess are in the list for `FeatureManagement.checkPermission` (cases featuremgmt/*, tests/Tst_FeatureManagement). The mirror keeps only the building user's PermissionSetAssignment rows and the SetupEntityAccess rows with `SetupEntityType = 'CustomPermission'` (`SETUP_FILTERS`), so counts of those two differ from the org's. `mirror.json` holds `runningUser`, the Id of the user that built the mirror; rows that name it name the run's own user when the records load. A name the org cannot look up (empty, with a space, new line or carriage return, or ending in `__`) raises an uncatchable UnexpectedException whose message carries an Id that differs on every call; no case pins it and the local message carries no Id.
