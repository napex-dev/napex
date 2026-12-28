# A schema claims a type name does not exist only when it lists every name

## Context

Invalid type errors need certainty. Source, the standard schema and a partly read org do not list everything, and some platform inner types and marker interfaces are not listed by the Tooling API.

## Decision

A schema is complete only when read from an org with every object described. Uncertain cases count as possibly a type.

## Consequences

Marking an incomplete schema complete turns valid code into compile errors.

## In the code

- `packages/schema/src/format.ts`, `SchemaIndex.complete`: True when the schema lists every SObject type of the org, so a name not in it is certainly not an SObject. A schema read from source lists only the objects in the folder, and is never complete.
- `packages/schema/src/format.ts`, `SchemaIndex.settings`: The org settings that have a value (docs/explanation/design/saves.md). Missing in a schema built before they were read; a setting not listed is unread.
- `packages/schema/src/format.ts`, `ApexTypeNames`: types.json: the Apex type names an org has besides its SObjects. With a complete schema they make "Invalid type" certain (docs/explanation/design/language.md).
- `packages/schema/src/standard.ts`, `openStandardSchema.index.complete`: The project's own objects are not here: a name that is not in the standard schema may still be an SObject.
- `packages/schema/src/store.ts`, `SchemaStore.mayBeType`: Whether a written type name may name an SObject of the store (it lists no Apex types, so a name that is none may still be a type).
- `packages/schema/src/types.ts`, `UNLISTED_PLATFORM_TYPES`: Platform types the Tooling API's completions leave out: marker interfaces, which have no members. Found by `napex validate` on org code.
- `packages/schema/src/types.ts`, `TypeNames.constructor`: Code in the same namespace (the org's own, in a namespaced org) writes the class bare.
- `packages/schema/src/types.ts`, `TypeNames.mayExist`: Whether a written type name (`Foo`, `Schema.Account`, `ns.Cls.Inner`) may name a type of the org. false only when certain. User classes and native classes are the caller's to resolve first; this knows the org's names.
- `packages/schema/src/types.ts`, `TypeNames.mayExist`: Inner types of platform types (`Flow.Interview.MyFlow`, `Component.Apex.X`) are not listed.
- `packages/schema/src/types.ts`, `TypeNames.mayExist`: `Outer.Inner` of a type the org has: its inner types are not listed.
- `packages/real-org/src/org.ts`, `schemaFromOrg.complete`: An object that could not be described is missing, so a name not in the schema may still be an SObject.
