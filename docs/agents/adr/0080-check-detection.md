# napex check reports missing items only under names a retrieve can return

## Context

The check reads source text and checker results to find metadata the project lacks, and the result is turned into a retrieve.

## Decision

Fields are listed under the name the Metadata API holds them by, names that nothing can retrieve stay problems, and ambiguous references are not read. What cannot be named is a hint.

## Consequences

A new kind of reference needs a retrievable name or it must stay a problem or a hint. Listing something no retrieve returns makes --fetch-missing ask for it in vain.

## In the code

- `packages/project/src/check/check-project.ts`, `missingMetadata.hasRecordType`: After the record types above are listed: a RecordTypeId the schema lacks comes with them.
- `packages/project/src/check/check-project.ts`, `missingMetadata`: the site templates' built-in labels: no retrieve returns them
- `packages/project/src/check/field-items.ts`, `FieldItems.hasRecordType`: Whether a record type of the object is already listed as missing: its retrieval brings the object's RecordTypeId.
- `packages/project/src/check/field-items.ts`, `fieldItems`: Lists the items behind `reached` and behind the problems that name a field. Returns the problems that are no listed item: a name nothing can retrieve stays a problem, and gets one where only a query reached it.
- `packages/project/src/check/hints.ts`, `duplicateRuleHints`: The objects with a matching rule in source and no duplicate rule, active or not: a duplicate rule that only the org has is not run here. A rule of another object that matches against this one counts (`matchRuleSObjectType`).
- `packages/project/src/check/references.ts`, `recordTypeReferences`: Only a query that names both the type and its object is read: a name alone could be any object's.
- `packages/project/src/check/retrievable.ts`, `FROM_DEFINITION`: The relationships and fields an object's own file switches on: activities, history, sharing.
- `packages/project/src/check/retrievable.ts`, `retrievedName`: A custom field of Task or Event is a field of Activity, which is where it is retrieved from.
- `packages/project/src/check/retrievable.ts`, `definedObjects`: The lowercase names of the objects whose definition the source holds. An object file with no settings, as a retrieve of its fields writes, is none.
- `packages/project/src/check/retrievable.ts`, `usedAsChildren`: A `__r` name the line iterates, indexes, sizes or holds as a List is a child relationship: its lookup is a field of another object, which the name does not say.
- `packages/project/src/check/rollup-references.ts`, `rollupReferences`: A child the schema does not know is asked for whole: a retrieve of an object brings its fields. A partial describe lacks nothing for certain.
- `packages/project/src/check/rollup-references.ts`, `rollupReferences`: Only a custom field can be retrieved: a standard one the describe lacks is a feature of the org.
- `packages/project/test/folder-retriever.ts`, `filePatterns`: The Metadata API returns the object file along with a field.
