# A Minimum Access user's Task picklists need a permission; a partial save of an unreadable object is a row error

Decided by the recordings tests/Tst_RunAsUnsavedUser and tests/Tst_MinimumAccessDatabaseUserMode (scratch org `sandbar-conformance-sb`, docs/adr/0032 order 1), driven by the SOQL Lib and DML Lib suites. It extends docs/adr/0034 and 0035.

- **A user that was never inserted is the same user.** `System.runAs(new User(..., Profile = new Profile(Name = 'Minimum Access - Salesforce')))`, as both suites make it, has the permissions of the named profile: its Task create is refused (`DML operation INSERT not allowed on Task`), its Account is `Access to entity 'Account' denied`. A user with no profile at all makes `runAs` insert it, which fails on the missing `ProfileId`.
- **Task.Type is not a Minimum Access user's.** An optional picklist of Task or Event is a field that needs a permission, as an optional field of a checked object does (docs/adr/0034); the Subject is read as before (tests/Tst_ProfileObjectAccess). `SELECT Type FROM Task WITH USER_MODE` fails with `No such column 'Type' on entity 'Task'`, and `Security.stripInaccessible` removes it. The recording org hides Task.Type from every user, so the rule is the one the suite expects of a Minimum Access user, shown there for one case: a user whose profile or sets list the field keeps it.
- **A save of an object the user may not read.** An all-or-none save (every statement form, and `Database.*` with `allOrNone` true) throws `System.SecurityException: Access to entity 'Case' denied`. A partial save gives that row the error `CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY` (`DELETE_FAILED` for a delete) with the same message.
- **`Security.stripInaccessible` of AggregateResult rows** throws `System.InvalidParameterValueException: AggregateResult SObject types are not supported`, for every access type and with `enforceCrud` false too; an empty list is fine (case auth/007).
- **Field sets of a standard object** are the object's own from source or the org's export; with neither it has none, as an org that defines none shows (case describe/125).

## Left failing, with the reason

Five methods of the two suites stay red. Each expects an org where a Minimum Access user may create a Task (SOQL Lib's `toCursorWithSharing` and `toPaginationCursorWithSharing`) or a Case (DML Lib's three `toUpsertWithUserMode*`, which expect `fields being inaccessible on Sobject Case` where the recording gives `Access to entity 'Case' denied`). The recording org's Minimum Access profile refuses both objects, and the recording wins (docs/adr/0032). A recording from the suites' own org, with the profile's object grants, would settle them.

## Consequences

- SOQL Lib passes 923 of 925 methods (from 915), DML Lib stays at 418 of 421.
