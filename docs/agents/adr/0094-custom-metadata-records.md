# Custom metadata records are built from source to look like what getAll, getInstance and SOQL return in the org

## Context

The records exist only as source, while the org gives fresh read-only objects, typed values and particular parent records.

## Decision

Each call builds a new SObject, metadata relationships get stand-in parents and Ids, and a DeveloperName shared by project and package resolves the same way for every accessor.

## Consequences

Caching the objects, or failing a whole record for one field type that is not modelled, changes what Apex can do with them.

## In the code

- `packages/org/src/records/mdt-relationships.ts`, `mdtParent`: The parent a record from getInstance or getAll has: its DeveloperName and nothing else (case metadata/028).
- `packages/apex/classes/src/metadata/metadata-deploy.ts`, `CUSTOM_METADATA`: Metadata.CustomMetadata's fields; `protected` is a reserved word, so Apex writes `protected_x` (case tests/Tst_MetadataDeployData).
- `packages/apex/classes/src/metadata/metadata.ts`: Custom metadata types (cases metadata/*): `Widget__mdt.getAll()` and `getInstance()` over the records of the org's schema. The runtime routes the call to this hidden class, giving the type's name as the first argument.
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `record`: A fresh, read-only SObject for a schema row; the org hands out a new one per call (case metadata/003).
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `record`: A metadata relationship to EntityDefinition holds the object's Id, and its parent is the EntityDefinition (case metadata/027).
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `record.parent`: The parent a record from getAll or getInstance has is an EntityDefinition without values (QualifiedApiName reads null).
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `record`: A field of a type not modelled yet fails only when it is read, so the record's other fields stay usable.
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `value`: A Number field reads as a Decimal with at least one decimal place: 42 is 42.0 (case metadata/002).
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `meant`: The record a DeveloperName means among those that have it, which the project and a package may both do: `getAll` and `getInstance` answer the same one (cases metadata/014, 015). SOQL reads them all.
- `packages/org/src/querying/views/custom-metadata-rows.ts`, `customMetadataRows`: The type's records as SOQL reads them: always visible, test or not (case metadata/008).
- `packages/apex/classes/src/metadata/metadata.ts`, `getAll.impl.named`: Keys are the DeveloperName as written, in DeveloperName order (case metadata/001), without the namespace even for a managed type's records (case metadata/014); the Map may not be changed (case metadata/010).
- `packages/apex/classes/src/metadata/metadata.ts`, `getInstance.impl.named`: By DeveloperName, case-sensitively (case metadata/003); else by record Id (case metadata/004).
