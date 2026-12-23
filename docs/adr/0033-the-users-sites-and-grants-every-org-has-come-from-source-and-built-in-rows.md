# The users, sites and grants every org has come from source and built-in rows

A source-first run (docs/adr/0029) has no org to read the users an org always has, the sites it lists, or what its permission sets grant. Decided by the order in docs/adr/0032: the rows follow recordings of the scratch org, and where it has none, the decision on the issue.

- **Users.** Besides the running user, a run has Automated Process (UserType `AutomatedProcess`, no profile visible), an active integration user (license Salesforce Integration, profile Minimum Access - API Only Integrations), and a Guest user for each site in source. Field values follow the scratch org's users (cases tests/Tst_BuiltInUsers). The scratch org has no user on the Salesforce Integration license, so that user's values are copied from its Analytics integration user and rest on the decision of #188, not on a recording. `--seed` still adds the org's other users. A username carries the organization's Id in lowercase.
- **Sites.** A `*.site-meta.xml` (CustomSite) or `*.digitalExperienceConfig-meta.xml` makes a `Site` row (Name from the file, MasterLabel, UrlPathPrefix, SiteType, Status), a `DomainSite` row on the domain its type answers on (Salesforce Sites on the Sites domain, Experience sites on the Community domain), and the site's Guest user with a guest profile `<label> Profile` (from source when it is there). The two `Domain` rows exist once a run has a site. A `Network` row is not made: the standard schema has no Network object (the default scratch org has no Experience Cloud), so a `*.network-meta.xml` stays unread.
- **Users get their defaults.** A user saved without IsActive is active, and its UserType is its profile's, which follows the license: a source profile takes it from its `<userLicense>`.
- **Custom permissions and grants.** Each `*.customPermission-meta.xml` makes a `CustomPermission` row (namespace from the source folder). A permission set's enabled `customPermissions` and `classAccesses` make `SetupEntityAccess` rows; a group's `permissionSets` make `PermissionSetGroupComponent` rows, and the group's own permission set takes the access of each, as the scratch org shows. Pages are not made: the run has no ApexPage rows. Muting permission sets are not read. Object and field permissions are #274.
- **Async jobs are transactions.** Mixed DML is tracked per job: setup DML in a test does not stop a queueable's data DML (cases tests/Tst_AsyncMixedDml).

## Considered options

- **Load these users only from `--seed`.** Rejected: every source-first run would need an export before a query for active users or a guest found anyone.
- **A User's UserType derived on read.** Rejected: the org stores it, and a query filters on it.

## Consequences

- Queries by UserType, by active users and by Site now find rows; a project whose test only passed because nobody was active now sees the org's behavior.
- Anything more per site (Network, Experience pages, `Label.site.*`) stays a Gap until recorded in a communities scratch org.
