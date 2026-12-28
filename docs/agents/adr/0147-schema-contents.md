# A schema holds object describes and metadata, and of records only the setup rows a test sees without SeeAllData

## Context

Tests see some setup objects without SeeAllData, and some of those rows name the user who read the org.

## Decision

Only a fixed list of setup objects is kept, some filtered to the building user or to custom permission grants. Rows naming that user stand for the running user.

## Consequences

An object with no rows is recorded as empty, while one that could not be read is left out and reported. Namespaced kinds keep a library's and the project's components apart.

## In the code

- `packages/schema/src/format.ts`, `SchemaIndex.runningUser`: The Id of the user the schema was built as: the org's own rows that name that user stand for the running user.
- `packages/schema/src/format.ts`, `SETUP_OBJECTS`: Setup objects whose records a test sees without SeeAllData and the schema keeps from an org. Checked in the scratch org (cases/tests/Tst_SetupObjects).
- `packages/schema/src/format.ts`, `SETUP_FILTERS`: Setup objects the schema keeps only some rows of, as a SOQL condition. `$USER` is the building user's Id. PermissionSetAssignment: the user's own; SetupEntityAccess: the custom permission grants (docs/explanation/design/project.md).
- `packages/schema/src/layering/layer-files.ts`, `NAMESPACED`: The kinds whose components a namespace tells apart: a library's and the project's of one name are two. The org names the others (a profile, a role, a group, a site) without one.
- `packages/schema/src/standard.ts`, `buildStandardSchema`: Writes the standard schema of a variant from a schema built from its org: the standard objects only, as one compressed artifact and a manifest, under `dir`. The same schema gives the same artifact bytes.
- `packages/schema/src/store.ts`, `SchemaStore.setupRecords`: The setup objects whose records the store holds, with them: what a test sees without SeeAllData (docs/explanation/design/project.md). The org's rows that name the user the schema was read as name `runningUser` here.
- `packages/real-org/src/org.ts`, `schemaFromOrg.setupRows`: Left out of `records` (not stored as empty): the org has rows we could not read, and `skipped` names it.
- `packages/real-org/src/org.ts`, `schemaFromOrg.records`: An object with no rows is still recorded: the org has none, and a test sees none.
