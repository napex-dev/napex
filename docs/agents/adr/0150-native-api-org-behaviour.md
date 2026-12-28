# Native APIs reproduce the org's particular answers, with stand-ins where its values cannot be known

## Context

Several library calls return values or refusals that could not be derived from their signatures, and some Ids differ per org.

## Decision

Each native class follows its recordings: stable hashed Ids stand in for durable Ids, Java's encoding rules are kept, and a case that cannot be answered exactly is a Gap.

## Consequences

A simpler implementation with the platform's JavaScript equivalent would differ on the recorded inputs.

## In the code

- `packages/org/src/formulas/composed-fields.ts`, `PERSONAL_FOLDER`: The folder the org names a template kept in a user's own folder: FolderId holds the user's Id.
- `packages/org/src/formulas/composed-fields.ts`, `reachesParent`: Whether a lookup reaches its parent in a query. EmailTemplate.Folder reads only Folder records: a template in a user's folder has a null Folder (the org counts it with every other template whose Folder.Name is null).
- `packages/apex/classes/src/encoding/encoding.ts`, `decodeBytes`: Node's iso-8859-1 TextDecoder is windows-1252; Latin-1 maps each byte to the code point of the same number.
- `packages/apex/classes/src/encoding/encoding.ts`, `urlDecode.out`: Literal characters pass through as they are; each run of %XX escapes is decoded as bytes in the charset.
- `packages/apex/classes/src/encoding/encoding.ts`, `base64Decode.impl.t`: Whitespace is ignored and padding is optional (case encoding/009).
- `packages/org/src/records/entity-definition.ts`, `entityId`: The Id the field holds for an object: a standard object's name, a custom object's 15-character durable Id (`01I` and 12 characters; the org's are its own, so these are stable stand-ins).
- `packages/org/src/records/entity-definition.ts`, `fieldId`: The text a FieldDefinition field holds: `Account.Name` for a standard object, the object's durable Id and the field's for a custom one.
- `packages/org/src/records/entity-definition.ts`, `fieldRecord.named`: The durable Id of a custom object's field holds a hash; the record's source name is what a Napex run knows.
- `packages/org/src/querying/views/event-bus-subscribers.ts`, `BUILT_FIELDS`: The fields a row carries; the rest (Position, Tip, LastProcessed, ...) are not recorded. Id is not: its value is not recorded (Gap `EventBusSubscriber .<field>, whose value is not recorded`).
- `packages/org/src/querying/views/event-bus-subscribers.ts`, `subscriberRows`: The EventBusSubscriber rows a query sees: one per Apex trigger on the `__e` object its Topic names, whether or not anything was published. Retries and LastError are what the event bus holds for the trigger (cases tests/Tst_SvRetrySubscriber), 0 and null until it asks for a retry; Status is Running throughout. An exception that is not retried changes neither: Sb_Event_Trg always throws in the org, as its insert misses a required field. No row is stored. A query this cannot answer exactly raises a gap instead of returning fewer rows.
- `packages/org/src/querying/views/event-bus-subscribers.ts`, `subscriberRows.lowerSet`: A Topic no event of the schema has lists no row, as Sb_None__e in the case; nor do two different values ANDed with =.
- `packages/apex/classes/src/system/featuremanagement.ts`, `unlookable`: The org raises an UnexpectedException that no catch block can handle for a name it cannot look up (the empty string, a name with a space, a new line or a carriage return, a name ending in `__`). Its message carries an Id that differs on every call, so no case can pin it and the name is a loud gap rather than a synthesized error (docs/explanation/design/principles.md).
- `packages/apex/classes/src/system/featuremanagement.ts`, `parameterOf`: The parameter of the name and type that source defines (case featuremgmt/008): a name it lacks, or has with another type, finds no result. A null name is the org's uncatchable error, a Gap.
- `packages/org/src/saving/duplicates/duplicate-search.ts`, `rulesOf`: The org names a custom object by its Id there when asked by record Id, and that differs per org.
- `packages/org/src/saving/duplicates/duplicate-search.ts`, `rulesOf`: A new org's standard rules are rows the run can query, and their fuzzy matching is not built.
- `packages/org/src/saving/duplicates/duplicate-search.ts`, `standardFinding`: The standard Contact rule's finding: it allows the save of what it finds, with its alert (case soql/318).
- `packages/org/src/saving/duplicates/duplicate-search.ts`, `storedToCheck.distinct`: An Id named twice is checked once, and counts once against the batch (case soql/318).
- `packages/org/src/saving/duplicates/duplicate-search.ts`, `storedToCheck.stored`: The org answers a list of only unknown Ids with a result each, and drops them from a list that names a record too (case soql/318).
- `packages/apex/classes/src/system/id.ts`, `idValueOf`: Id.valueOf: an 18-character text keeps its own suffix. Up to API 53 any suffix passes; later the suffix must be the checksum of the first 15, exactly (cases types/193, tests/Tst_NpspIdsByVersion). Where between 53 and 67 the rule changes is the reference guide's 54.
- `packages/apex/classes/src/metadata/metadata-deploy.ts`, `metadataDeployClasses.register.extensible`: A project's test subclasses it to give a job Id of its own.
