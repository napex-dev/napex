# The setup records of a run are built to look like a new org's, from built-ins, source and flags

## Context

Tests query users, profiles, permission sets, roles, sites and the organization, which a real org creates itself.

## Decision

Built-in rows follow what recordings show, source rows are layered as a deploy would, and placeholders for the user and organization are filled in when the run knows their Ids. A profile has a permission set of its own, except System Administrator, which is not restricted.

## Consequences

Some descriptions and group types are duplicated in the standard library and must stay in step. Removing a built-in row or value changes what queries in tests find.

## In the code

- `packages/project/src/open/source/profile-record-types.ts`, `readRecordTypeVisibility`: What each profile and permission set makes visible, by the name the org gives the profile (`profileNameOf`), the profile being the one deploying the folders leaves (`layerProfiles`). A default that is not visible is dropped: the org refuses to deploy one (`Default record type must be visible`, seen in a scratch org). An Admin profile that lists no record type is left out, as of a retrieve that left the entries out: the permission sets alone do not say what the org assigns.
- `packages/project/src/run/run.ts`, `RunOptions.seed`: The org's existing records (`readOrgData`, `setup/org-data.ts`). The setup objects' are seen by every test, the rest only by SeeAllData tests and scripts (docs/explanation/design/project.md).
- `packages/project/src/run/run.ts`, `ProjectRun`: A project ready to run. Its runtimes share only read-only inputs.
- `packages/project/src/setup/setup-hierarchy.ts`, `ROLE_GROUP_TYPES`: The Group Types the org makes for each role (org/src/saving/objects/setup-objects.ts makes the same for a role saved by DML).
- `packages/project/src/setup/setup-hierarchy.ts`, `listed`: The names a member block lists under a tag: `<roles><role>A</role></roles>` and `<roles>A</roles>` both give A.
- `packages/project/src/setup/setup-hierarchy.ts`, `addRoleHierarchy`: A group of source includes the bosses of its members unless it says otherwise, as one saved by DML does (case tests/Tst_SharingRules).
- `packages/project/src/open/source/setup-metadata-views.ts`, `id18Of`: The 18-character form: a flow's DurableIds are Strings, which a query compares to the Id a bind variable holds, always in 18 characters.
- `packages/project/src/open/source/setup-metadata-views.ts`, `apexTriggerRows`: The ApexTrigger rows: one per source trigger, a library's under its namespace with the body hidden, as a package's classes are.
- `packages/project/src/open/source/setup-metadata-views.ts`, `flowViewRows`: The FlowDefinitionView and FlowVersionView rows of the active flows the project holds: version 1 is the active one, its DurableId the definition's ActiveVersionId.
- `packages/project/src/setup/setup-permissions.ts`, `addProfilePermissionSets`: Every profile has a permission set of its own (`IsOwnedByProfile`), which says what the profile may do, and the running user is assigned the one of their profile: code that asks the user's permission sets whether they may customize the application finds it there (case soql/166).
- `packages/project/src/setup/setup-permissions.ts`, `rowNamed`: The row of a name as a folder of this namespace means it: its own, else the project's, else any. `ns__Name` names a library's.
- `packages/project/src/setup/setup-permissions.ts`, `SOURCE_PROFILE`: The Description of the permission set of a profile defined in source: the run's access check restricts such a profile (org/src/access/access.ts holds the same text).
- `packages/project/src/setup/setup-permissions.ts`, `BUILT_IN_PROFILE_SET`: The Description of the set of a built-in profile (the same text is in org/src/access/access.ts, which does not hold a System Administrator to field permissions by it).
- `packages/project/src/setup/setup-permissions.ts`, `addObjectAccess`: ObjectPermissions and FieldPermissions rows for what each profile and permission set of source grants, its user permissions on the set, and SetupEntityAccess for the classes a profile gives (docs/explanation/design/access.md, docs/explanation/design/preview.md). A profile is held by a permission set of its own, as in the org (IsOwnedByProfile). The System Administrator profile has none: it is not restricted.
- `packages/project/src/setup/setup-permissions.ts`, `addGrants`: SetupEntityAccess for each custom permission and Apex class a permission set lists as enabled, parented by the set (cases tests/Tst_CustomPermissions). A muting set has rows of its own for the custom permissions it lists, and a group's own permission set holds the rows of each set in it less those its muting sets list (case tests/Tst_MutedAccess). A PermissionSetGroupComponent names each set and muting set of a group.
- `packages/project/src/setup/setup-permissions.ts`, `addGrants.muting`: A muting set of the group is a component too: the run takes what it lists from the group's members (case tests/Tst_PermissionSetKinds).
- `packages/project/src/setup/setup-sites.ts`, `siteSource`: The Site row of a CustomSite or DigitalExperienceConfig file. The name is the file's: a site of the new Experience Builder has no CustomSite file, only its config (SiteType ChatterNetworkPicasso).
- `packages/project/src/setup/setup-sites.ts`, `domainRows`: The two domains every org lists: the one Experience sites answer on and the one Salesforce Sites answer on, named for the org (case tests/Tst_SiteRows).
- `packages/project/src/setup/setup-users.ts`, `ORG_ID_LOWER`: In a username or an address, the organization's Id in lowercase, which `withRunningUser` puts in.
- `packages/project/src/open/open.ts`: `apexTestAccess` of sfdx-project.json assigns nothing: `sf apex run test` from a project that lists a permission set under it leaves the running user without it (tests/Tst_ApexTestAccess, run that way by hand).
- `packages/project/src/setup/setup.ts`, `RUNNING_USER`: The running user's and the organization's Id in rows made before the run's own Ids are known.
- `packages/project/src/setup/setup.ts`, `LICENSE_USER_TYPES`: The UserType of a user whose profile has the licence (lowercase name), as the org's profiles show it. A licence left out gives Standard.
- `packages/project/src/setup/setup.ts`, `setupRecords`: A profile that ships with the org was created by the org's own user (case soql/142).
- `packages/project/src/setup/setup.ts`, `setupRecords`: The org itself: a sandbox, as the scratch org the recordings come from is; its locale and time zone are the user's defaults (`--locale`, `--timezone`).
- `packages/project/src/setup/setup.ts`, `setupRecords.CreatedById`: The org was made by its first user, some time ago (case soql/160); Nebula Logger's home page shows both.
- `packages/project/src/setup/setup.ts`, `setupRecords.SignupCountryIsoCode`: The country of the org the recordings come from (case soql/316).
- `packages/project/src/setup/setup.ts`, `setupRecords`: The metadata name of the System Administrator profile is Admin; the built-in row is it.
- `packages/project/src/setup/setup.ts`, `setupRecords.license`: A profile's \<userLicense> is the Name of a UserLicense row; one the org does not list leaves the profile with none.
- `packages/project/src/setup/setup.ts`, `setupRecords`: A permission set group is stored with a permission set of its own, the one an assignment of the group is against.
- `packages/project/src/setup/setup.ts`, `setupRecords.CommunityNickname`: Every user has a nickname: an update of the running user (a test setting its Email) refuses a user without (case order/007).
- `packages/project/src/setup/setup.ts`, `setupRecords`: The users every org has come after the running user, which is the first row of User.
- `packages/project/src/setup/setup.ts`, `apexClassRows.Body`: A package's source is hidden in the org it is installed in; the project's own is the Body, with the API version its meta file (else the project) names.
