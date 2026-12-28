# SObject state records what was set, queried and locked, and field access follows from it

## Context

The org's behaviour on read and write depends on how a record was made: by query, trigger, deserialization, event publishing or custom metadata.

## Decision

SObjectState keeps those facts and every read and write goes through the shared helpers. Source reads, `get`, direct assignment and `put` differ where the org's do.

## Consequences

Bypassing the helpers loses errors the org raises. Custom metadata records take in-memory writes but never DML.

## In the code

- `packages/apex/model/src/index.ts`, `CUSTOM_METADATA_CLASS`: The hidden native class whose statics the runtime calls for `Widget__mdt.getAll()` and `getInstance()`, with the type's name as the first argument.
- `packages/apex/model/src/index.ts`, `CUSTOM_SETTING_CLASS`: The hidden native class whose statics the runtime calls for `Setting__c.getOrgDefaults()`, `getInstance()` and the rest, with the type's name as the first argument.
- `packages/apex/model/src/sobjects.ts`, `SObjectState.fields`: Fields that were set, by lowercase name, in the order they were first set. A field set to null stays (`Account:{Name=null}`, case sobjects/009).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.incompleteChildren`: Child relationships, lowercase, whose JSON.deserialize'd QueryResult was not `done`: reading the list throws a QueryException (case json/019).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.queried`: Set on a record a query returned: the fields and relationships it selected, lowercase. Reading a field it did not select throws (case soql/007).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.eventId`: A published platform event's key (`e00xx...`): the org keeps it on the event the code holds, though the describe lists no Id. Reading `Id` then throws, `isSet('Id')` is true and `new Map<Id, SObject>(events)` keys by it (case events/007).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.unmade`: Fields, by lowercase name, that have a value in the org which this run cannot make: reading one is the named Gap.
- `packages/apex/model/src/sobjects.ts`, `fieldValue`: Fifteen zeros written to an Id or reference field gain their suffix, though the text alone is no Id (case types/250).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.readOnly`: A trigger's record that may not be changed: after triggers, and Trigger.old (case triggers/009).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.allowFieldTruncation`: What `setOptions` gave the record: a DML statement that saves it cuts a text too long for its field when allowFieldTruncation is on (case dml/310).
- `packages/apex/model/src/sobjects.ts`, `SObjectState.hashOrder`: A record JSON.deserialize built: the org keeps its fields in a Java HashMap keyed by the describe's spelling, so they print in hash order (case json/009). See orderedFields.
- `packages/apex/model/src/sobjects.ts`, `orderedFields`: The fields that are set, in the order the org prints and serializes them: the order first set, or for a deserialized record (hashOrder) a Java HashMap's order: bucket by bucket, each bucket in the order set (case json/009).
- `packages/apex/model/src/sobjects.ts`, `lowerName`: The name of a field, a relationship or an object in lowercase, as one shared string: the same names are asked for all the time.
- `packages/apex/model/src/sobjects.ts`, `lowerName`: Dynamic Apex can ask for any number of names.
- `packages/apex/model/src/sobjects.ts`, `isEventId`: `ev.Id` on a platform event: it compiles and reads null, though the describe lists no Id; assigning it throws "Invalid field Id" (cases events/006, 008).
- `packages/apex/model/src/sobjects.ts`, `isPlatformEvent`: Whether an object is a platform event: a custom one (`__e`) or a standard one, which the schema lists with a ReplayId and an EventUuid and no Id (FlowOrchestrationEvent).
- `packages/apex/model/src/sobjects.ts`, `isWriteable`: Whether Apex code may assign the field. The org says "Field is not writeable" for one that is neither createable nor updateable, except `Id` (cases sobjects/032, 033, 035).
- `packages/apex/model/src/sobjects.ts`, `isReadOnlyYetSettable`: Six EventLogFile fields are neither createable nor updateable, yet compile as assignment targets and take a constructor argument. `put` and assignment work only while every class on the stack is before API 67; a constructor works at any version (cases tests/Tst_PutReadOnlyBlob, Tst_PutReadOnlyBlobAt67, compile/249).
- `packages/apex/model/src/sobjects.ts`, `oldCodePuts`: Before API 67 `put` takes many read-only fields and refuses others, and the schema does not tell them apart. The audit, formula, auto number and four EventLogFile fields are refused as recorded; any other read-only field raises the Gap (Gap `SObject.put of the read-only field`).
- `packages/apex/model/src/sobjects.ts`, `fieldApexType`: The Apex type of a field's values, from its describe type. Number fields are Decimal (case sobjects/010).
- `packages/apex/model/src/sobjects.ts`, `fieldApexType`: A metadata relationship to EntityDefinition or FieldDefinition holds an object's or field's name (or durable Id) as text (case metadata/027).
- `packages/apex/model/src/sobjects.ts`, `fieldApexType`: The header of a change event is a platform class (case events/011).
- `packages/apex/model/src/sobjects.ts`, `getField`: An unset checkbox on a custom metadata record reads false, not null (case metadata/016).
- `packages/apex/model/src/sobjects.ts`, `isCustomMetadata`: Whether the object is a custom metadata type (`__mdt`): its records take field writes in memory, DML never (cases metadata/016-026).
- `packages/apex/model/src/sobjects.ts`, `setField.e`: No catch clause catches this one, and finally does not run (cases metadata/007, 009).
- `packages/apex/model/src/sobjects.ts`, `isStored`: Whether the record has an Id: a field only an insert may set then refuses a change, by assignment and by `put`, however the record was made; without one it takes it, a clone of a queried record too (cases tests/Tst_Reparent, dml/504, dml/1179).
- `packages/apex/model/src/sobjects.ts`, `isFixedMaster`: Whether the field is a custom master-detail that is not reparentable: an update may name its master only as it is (case dml/504).
- `packages/apex/model/src/sobjects.ts`, `putField`: The org stores what put is given, whatever the field's type (case metadata/017).
- `packages/apex/model/src/sobjects.ts`, `putField`: Unlike direct assignment, put accepts an Id from another object (json/031).
- `packages/apex/model/src/sobjects.ts`, `fieldValue`: A lookup accepts the short form too, including via SObject.put (core/033). A custom metadata relationship keeps a name it is given, such as the field name of a relationship to FieldDefinition (case metadata/032).
- `packages/apex/model/src/sobjects.ts`, `fieldValue`: A String, number or Boolean is refused by a Date or Datetime field (case sobjects/122); a temporal value is held as a Ref.
- `packages/apex/model/src/sobjects.ts`, `readFieldAsSource`: A field read as Apex source writes it (`record.Field__c`): a checkbox that is unset or null reads false, while `get('Field__c')` still returns null (case sobjects/071).
- `packages/apex/model/src/sobjects.ts`, `readParent`: A parent record for Apex code to read; one a query did not select throws, as a field does (case soql/143).
- `packages/apex/model/src/sobjects.ts`, `putRecordError`: `addError` and a failed all-or-none DML put one error on a record per field, the record's own under the empty key: a later error for the same field replaces the earlier and keeps its place in the order added. A save result returns that order (cases dml/1170-1173, dml/1175); `getErrors` of the record lists by field name, the record's first (cases sobjects/057, 066, 069).
