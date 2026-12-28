# The schema built from source adds what the platform adds and source never states

## Context

Source states only customizations. The org adds system fields, access flags, defaults, relationship names and length rules that differ by kind of object.

## Decision

The source reader synthesizes these from the object's kind and settings, and marks standard objects and child relationships partial. Name is nillable for a text name, events have no Id, and custom metadata is never written.

## Consequences

Removing a synthesized detail makes a source-built describe differ from the org's. Customized standard fields that declare no type are left to the standard schema.

## In the code

- `packages/schema/src/source/source-fields.ts`, `systemFields`: An event has no Id: it is published, never stored or read back by Id.
- `packages/schema/src/source/source-fields.ts`, `systemFields.text`: Custom metadata is read, never written: its fields are neither createable nor updateable.
- `packages/schema/src/source/source-fields.ts`, `systemFields`: An org describes a text Name as nillable and defaulted: a record saves without one.
- `packages/schema/src/source/source-fields.ts`, `VIEWED_DATES`: Only the object's tab gives a custom object these two, not search or activities (cases describe/257-259), and the tab may lie in another source folder.
- `packages/schema/src/source/source-fields.ts`, `locationParts`: The latitude and longitude fields a Location field has (case describe/121): `Geo__c` gives `Geo__Latitude__s` and `Geo__Longitude__s`, two doubles of the field's scale that are writable, while the Location field itself is not.
- `packages/schema/src/source/source-objects.ts`, `newObject.access`: The describe's access flags: custom metadata is only read, a platform event only published, anything else used normally.
- `packages/schema/src/source/source-objects.ts`, `newObject.partial`: A standard object in source lists only its customized fields.
- `packages/schema/src/source/source-objects.ts`, `applyObjectMeta`: Its metadata has no plural label: the org describes it with the label (the custom settings of an org's own describes).
- `packages/schema/src/source/source-objects.ts`, `applyObjectMeta`: The org describes a hierarchy setting as searchable, a custom object without Search enabled not (case describe/014). A list setting too (case tests/Tst_Q90Describe).
- `packages/schema/src/source/source-objects.ts`, `applyObjectMeta`: A list setting's name is at most 38 characters, and required.
- `packages/schema/src/source/source-objects.ts`, `applyObjectMeta`: The records of a detail object belong to their master's owner: no OwnerId.
- `packages/schema/src/source/source-objects.ts`, `fieldFromXml.writable`: A Location field is written through its latitude and longitude fields (case describe/121).
- `packages/schema/src/source/source-objects.ts`, `fieldFromXml.length`: The describe gives a text formula 1300 characters and a number formula 18 digits, whatever the source says.
- `packages/schema/src/source/source-objects.ts`, `fieldFromXml.formulaTreatBlanksAs`: Without the element the formula treats blanks as blanks, the org's default.
- `packages/schema/src/source/source-objects.ts`, `fieldFromXml.relationshipName`: \<relationshipName> is the child relationship's name (`Contacts`); the parent's is the field's with __r, as the org describes it.
- `packages/schema/src/source/source-objects.ts`, `lookupFilterOf`: A lookup's `<lookupFilter>`, when a save is held to it: an inactive or optional filter refuses nothing.
- `packages/schema/src/source/source-objects.ts`, `lookupFilterOf.path`: A `$` source ($Source, $User) is the platform's name, not the package's.
- `packages/schema/src/source/source.ts`, `sourceObjectNames`: Activity holds the fields Task and Event share; it is no SObject type.
- `packages/schema/src/source/source.ts`, `schemaFromSource.addField.tracked`: Read before the type: a standard field's file may state none.
- `packages/schema/src/source/source.ts`, `schemaFromSource.addField`: A customized standard field declares no type; its schema is not in source.
- `packages/schema/src/source/source.ts`, `schemaFromSource.addField`: The scale belongs to the two parts: the Location field itself has none.
- `packages/schema/src/source/source.ts`, `schemaFromSource.addField.relationship`: Activity is no SObject type: a lookup declared on it is a child of the parent through LookedUpFromActivity.
- `packages/schema/src/source/source.ts`, `schemaFromSource.dropUntracked`: No field's trackHistory counts on an object whose own file has history off.
- `packages/schema/src/source/source.ts`, `schemaFromSource`: A retrieve of components alone writes this file too: it is the object's own only when it says something of the object.
- `packages/schema/src/source/source.ts`, `schemaFromSource`: A deploy also takes fields and record types written inside the object's own file, not decomposed beside it.
- `packages/schema/src/source/source.ts`, `schemaFromSource`: Workflow rules, field updates and tasks lie beside objects/ too: the workflow rules phase runs them (docs/explanation/design/saves.md). Each is its own component: a folder may hold an update or a task whose rule is in another.
- `packages/schema/src/source/source.ts`, `schemaFromSource`: An event is published and custom metadata read: the fields of source are never updateable there, nor createable on metadata.
- `packages/schema/src/source/source.ts`, `schemaFromSource`: A package's records name its own objects bare (`Log__c`); installed, the metadata relationship holds the name the org gives them.
- `packages/schema/src/source/source.test.ts`: Source never knows the platform's child relationships (ContentDocumentLinks, Histories...).
- `packages/schema/src/source/source.test.ts`: The org describes a list setting with SetupOwnerId as well.
