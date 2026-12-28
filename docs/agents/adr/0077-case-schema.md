# A case runs against the standard schema, the conformance org's source and the org data that only that org has

## Context

Source cannot say the key prefixes, record type Ids, hidden fields, grants and setup rows that the scratch org assigned.

## Decision

Those facts are read from the org into packages/conformance/org-data and laid over the standard schema and the project source. Variant source is deployed only to its variant.

## Consequences

A change to the org's running user, permission sets or source has to be repeated there, or local runs stop matching recordings.

## In the code

- `packages/conformance/src/local/schema.ts`, `VARIANT_SOURCE_DIR`: Source only a variant's org deploys, `<variant>/default/...`: it needs something that variant has and the default org lacks.
- `packages/conformance/src/local/schema.ts`, `ORG_DATA_DIR`: What the scratch org has that neither the standard schema nor its source holds, as files read from the org (README in org/): `org-assigned.json` the key prefixes, record type Ids and hidden fields the org gave its source's components (the project schema derives the rest of a custom object's describe from source, docs/explanation/design/project.md); `objects/` the describes of what the org has beyond that: OpportunityLineItemSchedule and the schedule fields of Product2 and OpportunityLineItem (its org has product schedules on, the standard schema's off), the managed package's custom metadata type, and Sb_Formula__c, whose field order is the org's creation order; `customMetadata/` the custom metadata records with their Ids; `records/` its setup records, with `variants/<variant>/records/` replacing the ones of that name; `org.json`.
- `packages/conformance/src/local/schema.ts`, `RUNNING_USER_SETS`: The permission sets the scratch org's running user holds, as its PermissionSetAssignment rows list them: what record types it is assigned (case dml/503).
- `packages/conformance/src/local/schema.ts`, `caseClassNames`: The names of every class in the cases, as a project's source classes are: `Invalid type` is a name in none of the platform's types, the objects and these.
- `packages/conformance/src/local/schema.ts`, `scratchSchema.org.hidesFields`: The recordings are of a user who cannot see some fields: anonymous Apex does not see them either.
- `packages/conformance/src/local/schema.ts`, `withOrgRecordTypeIds`: A record type read from source takes the Id of the org's row of it, which source cannot say: a record's RecordTypeId then finds that row.
- `packages/conformance/src/local/schema.ts`, `profileGrants`: The ObjectPermissions of the org's own profiles on their exported sets, which the export lists none of: the rows a project's run has (case soql/277).
- `packages/conformance/src/local/schema.ts`, `rowsOnlyInSource`: The rows of `main/` which the org-data export lacks: read by the project's own reader, so that a case checks it (cases messaging/152, soql/317).
- `packages/conformance/src/local/schema.ts`, `GRANTS_FROM_SOURCE`: The permission sets whose object and field permissions come from source, as the org-data export lists none of them: Sb_Conformance, which the scratch org's running user holds (docs/explanation/design/access.md), and Sb_RecordTypeDefaults, which a case gives its own users (tests/Tst_RecordTypeDefaultLanguage).
