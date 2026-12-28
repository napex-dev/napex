# Permissions are checked according to how the code and the query ask

## Context

User mode, system mode, security-enforced queries, class sharing and hidden fields each change what code can see.

## Decision

Queries carry their access mode. Anonymous Apex does not see fields hidden from the building user in a recorded org's schema, and sharing is decided by the nearest class that declares it.

## Consequences

A project's own schema has no building user, so its hidden marks are not applied.

## In the code

- `packages/apex/model/src/contract.ts`, `NativeContext.classSharing`: The sharing of the class whose code made this call: `without` when the nearest class that declares its sharing says `without sharing`, `with` otherwise (docs/explanation/design/access.md).
- `packages/apex/model/src/query.ts`, `Query.mode`: WITH SYSTEM_MODE: none of the running user's permissions is checked (cases tests/Tst_FieldAccess).
- `packages/apex/model/src/query.ts`, `Query.userMode`: WITH USER_MODE: checked as any user's, an administrator's included (docs/explanation/design/access.md).
- `packages/apex/model/src/query.ts`, `Query.securityEnforced`: WITH SECURITY_ENFORCED: object and field permissions are checked, in a class of any API version (case tests/Tst_ApiVersionAccess).
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe.externalSharingModel`: The object's default access for external users, as its source says (`externalSharingModel`); the org adds `<Name>__Share` when this or `sharingModel` is Private or Read.
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.hidden`: The org has the field, but the describe of the user who built the schema does not show it (field-level security, or a field the API never shows). From EntityParticle. Classes compile against it; anonymous Apex run as that user does not (docs/explanation/design/language.md).
- `packages/apex/model/src/sobject-schema.ts`, `OrgSchema.hidesFields`: The schema marks the fields the building user cannot see as `hidden` and the run models that user (a recorded org's schema, conformance): anonymous Apex does not see them, and describes and required-field checks leave them out. A project's schema has no building user: its hidden marks are not applied (docs/explanation/design/project.md).
