# The org reader fills what the REST describe does not say from the Tooling API

## Context

The describe is filtered by the building user's field-level security and omits roll-up definitions and blank handling of formulas. EntityParticle has no queryMore, custom object stems are ambiguous and some listed columns cannot be queried.

## Decision

Hidden fields are added from EntityParticle, and roll-up and formula settings from CustomField metadata read in composite batches. Queries are chunked to stay within URL and page limits.

## Consequences

What cannot be read is reported in skipped, leaves the object partial, and only a missing object makes the schema incomplete.

## In the code

- `packages/real-org/src/describe.ts`, `fromDescribeField.length`: The describe reports every size key for every type; keep the ones that mean something.
- `packages/real-org/src/describe.ts`, `fromDescribeField.defaultValue`: A checkbox's default is false, which compact would drop; it is implied by the type.
- `packages/real-org/src/formulas.ts`: How each custom formula field reads blank number fields (docs/explanation/design/data.md). The describe gives a formula's text but not this; the Tooling API's CustomField.Metadata has it as formulaTreatBlanksAs. Metadata is read one field at a time, so only formula fields are fetched, in composite batches.
- `packages/real-org/src/formulas.ts`, `ACTIVITY_OBJECTS`: The objects that carry Activity's fields. The org reports a formula on them against the `Activity` table.
- `packages/real-org/src/formulas.ts`, `BATCH`: Subrequests per composite batch: the API's limit.
- `packages/real-org/src/formulas.ts`, `withBlankSettings.setting`: The org reports BlankAsBlank, its default, as null (checked in the conformance scratch org).
- `packages/real-org/src/formulas.ts`, `withBlankSettings.unknown`: A formula without its setting reads blanks as blanks, which may not be what the org does: name every one.
- `packages/real-org/src/formulas.ts`, `customFieldIds`: The CustomField Ids of the wanted fields (keyed `object.field`, lowercase), queried only on the objects that have them. TableEnumOrId is a standard object's name or a custom object's Id. A custom object's stem (`Rule`) may name Rule__c and Rule__mdt alike, so an Id stands for every object of its stem; the FullName each field's metadata comes back with says which it is.
- `packages/real-org/src/formulas.ts`, `customFieldIds`: IN lists of 100 keep each query well under the URL length limit.
- `packages/real-org/src/org.ts`, `BATCH`: Subrequests per composite batch: the API's limit.
- `packages/real-org/src/org.ts`, `schemaFromOrg`: Every SObject of the org with its fields, picklists, record types and child relationships, every custom metadata record, and the names of its Apex types (platform types and its own classes). What cannot be read is left out and listed in `skipped`; a missing object makes the schema incomplete.
- `packages/real-org/src/org.ts`, `schemaFromOrg.particles`: Fields the describe hides from the building user (docs/explanation/design/language.md). A failure leaves objects partial, not missing.
- `packages/real-org/src/org.ts`, `NON_QUERYABLE`: Fields the describe lists on a custom metadata type that a query refuses ("No such column").
- `packages/real-org/src/org.ts`, `queryAll`: nextRecordsUrl is absolute from /services: keep what follows the version.
- `packages/real-org/src/particles.ts`: Fields the describe does not show. The REST describe is filtered by the field-level security of the user who builds the schema, but classes compile against every field of the org (case sobjects/041 and a deployed class). The Tooling API's EntityParticle is not filtered, so the schema adds the fields only it lists, marked hidden, and takes a field as writeable when either source says so (docs/explanation/design/language.md).
- `packages/real-org/src/particles.ts`, `withParticles.fields.out`: Read-only for the building user only: Apex in classes may still write it.
- `packages/real-org/src/particles.ts`, `CHUNK`: Objects per EntityParticle query: the names go in the URL.
- `packages/real-org/src/particles.ts`, `particlesOfChunk`: EntityParticle has no queryMore: a query must fit one page. A chunk whose rows do not is split in two; one object's rows are read in pages by name.
- `packages/real-org/src/particles.ts`, `particlesOfChunk.page`: Over a page, the API either answers done: false or refuses the query outright.
- `packages/real-org/src/rollups.ts`: Roll-up summary fields' definitions from an org (docs/explanation/design/data.md). The describe says only `calculated: true` for a roll-up; the Tooling API's CustomField.Metadata has summaryForeignKey, summaryOperation, summarizedField and summaryFilterItems. Metadata is read one field at a time, so only roll-up candidates are fetched, in composite batches.
- `packages/real-org/src/rollups.ts`, `withRollups`: Each object with `rollup` set on the custom calculated fields without a formula whose metadata says they are roll-ups. A field whose metadata cannot be read keeps none (it reads null); failures are added to `failed`.
- `packages/real-org/src/rollups.ts`, `withRollups`: A change event copies its object's fields; its roll-ups are the object's.
