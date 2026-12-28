# Custom setting lookups follow the org owner chain and object identity

## Context

Hierarchy settings fall back field by field from user to profile to organization, and list settings return the same object within a run.

## Decision

The lookup builds a fresh record for a caller to change, converts numbers as storage reads them back, and caches list setting objects per run.

## Consequences

Returning stored rows directly would let a test change the org, and dropping the cache changes identity.

## In the code

- `packages/org/src/records/setting-values.ts`, `mergedSettings`: Fields the owner of a record fixes: a fallback never takes them from a less specific record.
- `packages/apex/classes/src/system/settings.ts`, `isHierarchy`: A hierarchy setting's Name is optional; a list setting's is its key (the describe says no more).
- `packages/org/src/records/setting-values.ts`, `stored`: A number as the org reads it back from storage: a Number field has at least one decimal place, 7 is 7.0 (cases settings/002, 007).
- `packages/org/src/records/setting-values.ts`, `chain`: The owners a record may belong to for an Id, most specific first: a user's profile comes between user and organization.
- `packages/apex/classes/src/system/settings.ts`, `instance`: The most specific record of the chain, each of its empty fields taken from the next one that has a value (case settings/009).
- `packages/org/src/records/setting-values.ts`, `hierarchySettingValue`: A field of a hierarchy setting for a user, as `getInstance(userId)` reads it: the most specific owner's value that is not empty; a checkbox no record sets is false (`$Setup` in a formula, case dml/142).
- `packages/apex/classes/src/system/settings.ts`, `shared`: A list setting's records are handed out as the same objects each time, within a run (case settings/008).
- `packages/apex/classes/src/system/settings.ts`, `byName`: `getInstance(String)` and `getValues(String)` of a list setting: by Name, case-sensitively (case settings/007).
- `packages/apex/classes/src/system/settings.ts`, `statics.getInstance.impl`: A null Id gives an empty record, not an error (case settings/005).
