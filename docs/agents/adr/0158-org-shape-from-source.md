# What an org assigns and source cannot say is derived stably from names

## Context

Key prefixes, record type and custom metadata Ids, History and Share objects and platform child relationships exist only in an org.

## Decision

Ids and prefixes are derived from names so they are the same on every run, without colliding with the standard schema. The History, Share and child relationships the org would add are added, and custom metadata types get m00 onwards in order.

## Consequences

Changing the derivation changes Ids that seeds and tests may hold. A user can state the org's real key prefixes with --key-prefix, and the real record type Ids with seeded RecordType rows.

## In the code

- `packages/project/src/open/org-shape.ts`, `prefixStart`: The first characters of a key prefix by kind of object, as an org assigns them: events `e0x`, custom metadata `m0x`, big objects `k0x`, anything else `a0x`...`azz`.
- `packages/project/src/open/org-shape.ts`, `keyPrefixes`: A key prefix for every object that has none: an org assigns one at creation, which source cannot say, so each gets a stable one from its name. It never repeats one in `taken` (the standard schema's) nor another object's; a collision moves to the next free prefix, objects taken in name order.
- `packages/project/src/open/org-shape.ts`, `keyPrefixes.start`: An org gives custom metadata types `m00`, `m01`... in the order they were made (sobjects/130), and a test may spell `m00`: the first free one.
- `packages/project/src/open/org-shape.ts`, `withMaster`: `recordTypes` with the Master record type, where the object has record types: it is the default when it is the only one. A standard object has them when the standard schema carries its Master record type (the objects an org lets record types on) or the source gives it one, a custom object always (`__c`, custom settings too). Every other standard object of the standard schema has an empty list: the org answers its four getRecordTypeInfos forms with nothing. The exception is the objects of `MASTER_THE_STANDARD_SCHEMA_LACKS`, which answer Master although the schema carries none for them; no other fact of the schema tells the two apart, so they are listed as recorded (cases describe/277-280). An object the schema has from elsewhere (source only, `__mdt`, `__e`) keeps no list, and its record types stay a Gap. A custom `__Share` object has an empty list and no child relationships (case describe/289).
- `packages/project/src/open/org-shape.ts`, `recordTypeId`: An Id for a record type of source, which cannot say it: of the record type kind (`012`), stable from the object and developer name, and different in every org like a real one.
- `packages/project/src/open/org-shape.ts`, `withCustomMetadataIds`: `records` of a custom metadata type with an Id on each that has none: the type's key prefix, then a part stable from the type and the record's developer name, so the Id is the same on every run and changes with neither a new record nor a file moved.
- `packages/project/src/open/org-shape.ts`, `recordTypeRows`: The RecordType rows of an object's record types, the Master record type left out: it has no row.
- `packages/project/src/open/org-shape.ts`, `hasShare`: Whether the org keeps a `__Share` table for the object, and so lists its `Shares` relationship: its default access is Private or Read for internal users, or for external users. A Public Read/Write object whose file states no external model is Private to external users, so it has the table, without owner rows; one that is Public Read/Write for both has neither table nor relationship (cases describe/289, compile/271, tests/Tst_ReadWriteShareRows).
- `packages/project/src/open/org-shape.ts`, `PlatformChild`: Child relationships every custom object has in an org, whatever its source says: files, notes, attachments and approvals (read from a describe of a custom object).
- `packages/project/src/open/org-shape.ts`, `CUSTOM_CHILDREN`: Child relationships every custom object has in an org (case describe/103, describe/015): files, notes, approvals, feeds, topics and the change events. The list is what the recording's org gives, Finance objects included.
- `packages/project/src/open/org-shape.ts`, `withMetadataChildren`: A custom metadata type the source defines lists every child relationship it has, none included: only metadata relationships can point at it. An org lists them by child name, then field, in code unit order, each restricted and none cascading (cases describe/267-269). A type only referred to stays a Gap.
- `packages/project/src/open/org-shape.ts`, `FEATURE_WRITABLE`: Fields the platform makes writable once the org's feature is on, which a new org's describe lists read-only: a project that writes one has the feature.
- `packages/project/src/open/schema.ts`, `projectSchema.shareCause`: A custom share object's `RowCause` lists the object's reasons first and then every value `AccountShare` lists, which the org gives every share object (case dml/996).
- `packages/project/src/open/org-shape.ts`, `shareOf.ParentId`: The parent cascades, so the rows go with their record, but the describe of the field answers no cascade delete and no relationship order (`cascadeUndescribed`), while the parent's `Shares` relationship answers cascade delete (case describe/289). `isCustom()` of a custom `__Share` object is false for the same reason: `isCustomObject` (`packages/org/src/records/describe-facts.ts`) reads the name, since the schema keeps `custom` for what the platform does with it.
- `packages/project/src/open/org-shape.ts`, `STANDARD_SHARES`: The standard share tables whose rows go with their record: deleting the record deletes them, undeleting brings them back (case tests/Tst_StdShareRows). Their parent column is `<Object>Id`.
- `packages/project/src/open/schema.ts`, `SchemaOptions.keyPrefixes`: The key prefixes the org assigned to custom objects, by object name: source cannot say them, and a record Id typed in source (a flow's formula) carries one.
- `packages/project/src/open/schema.ts`, `projectSchema.named`: A standard object the standard schema lacks gets none: its prefix is the platform's to say, so saving one is a Gap.
- `packages/project/src/open/schema.ts`, `projectSchema.prefixes`: A custom object's `__Share` object has none: its describe reports a null key prefix (case dml/146).
- `packages/project/src/open/schema.ts`, `projectSchema.platform`: `Invalid type` is a name in none of: the platform's types, the SObjects, the source's classes. Without a platform list every name is possible.
- `packages/project/src/open/schema.ts`, `projectSchema.names`: The same array each time: what is worked out from the names is kept by it.
- `packages/project/src/open/schema.ts`, `projectSchema.typed`: The org lists the record types of its objects as RecordType rows, which formulas and queries read (`RecordType.DeveloperName`).
- `packages/project/src/open/schema.ts`, `withOrgShape`: A custom object's children are the lookups of source plus the platform's (case describe/103), so its list is whole.
- `packages/project/src/open/variants.ts`, `variantRecordTypes`: The record types a variant's org has of itself, which the standard schema (without an org's own record types) lacks: Person Accounts makes Account a Business Account and a Person Account type. Their Ids are local, as the org's differ in every org.
- `packages/project/src/run/seeded-record-types.ts`, `withSeededRecordTypes`: A seeded RecordType row, not a flag, gives a record type its org's Id (issue 394). The row leaves the seed and its Id replaces the derived one in the describe and the setup row, so tests without SeeAllData read it too and SOQL lists the type once. Source stays the truth for what it says; the row fills only the columns source leaves empty, since an omitted checkbox column reads as false. A row that names no record type of source stays a plain seed record.
