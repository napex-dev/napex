# What the org schema does not know stays unknown

## Context

Schemas built from source or an incomplete schema lack fields, settings, record types and roll-up or filter definitions.

## Decision

Partial objects and child lists are marked, settings are true, false or unread, and a name is rejected only when certain. Reaching something that cannot be known is a Gap. False flags and null values are left out of describes.

## Consequences

Readers must treat absence by these marks, not as proof that something does not exist. Seed data is visible only to anonymous Apex and SeeAllData tests, though a lookup may still point at it.

## In the code

- `packages/apex/model/src/contract.ts`, `NativeContext.sobject`: The describe of an SObject type from the org's schema, by case-insensitive name. A standard object the schema lacks (source customizes it) is a Gap whatever the code does with it, unless the caller only describes it (`describing`: its name, label, flags; its fields are partial and a Gap of their own).
- `packages/apex/model/src/contract.ts`, `ProgramPort.customLabel`: The value of a custom label of the project's source by case-insensitive name (`Sb_Hello`, `ns.Label`); undefined for a name the source lacks, and a Gap when the project has no labels source.
- `packages/apex/model/src/contract.ts`, `NativeContext.orgSettings`: The org's settings the platform layer reads: each true, false or unread (docs/explanation/design/saves.md). Every setting is unread without a schema.
- `packages/apex/model/src/contract.ts`, `NativeContext.hidesFields`: Whether the run models a building user who cannot see the schema's `hidden` fields (a recorded org's schema); without one, no field is hidden.
- `packages/apex/model/src/contract.ts`, `ProgramPort.orgData`: The org's existing records this run sees: the user's seed data for anonymous Apex and for tests with SeeAllData=true, else none (docs/explanation/design/data.md).
- `packages/apex/model/src/contract.ts`, `ProgramPort.orgHolds`: Whether the user's seed data holds a record of this Id, seen or not: a save that points a lookup at it finds it, as the org does, though a test without SeeAllData cannot read it.
- `packages/apex/model/src/contract.ts`, `NativeContext.warn`: Tells the user something about the run that is neither its result nor a gap: a rule of the org that is not in source and did not run (docs/explanation/design/project.md).
- `packages/apex/model/src/contract.ts`, `SeedRecord.fields`: Its fields, Id first.
- `packages/apex/model/src/org-settings.ts`, `OrgSettings`: Each setting `true`, `false` or `undefined` (unread: the schema does not know, and no value stands in).
- `packages/apex/model/src/org-settings.ts`, `withUncovered`: `settings` with the settings whose value no recording covers (a project asked for it, no org was recorded with it): a save is a Gap naming each. The marks travel with a copy (`{ ...settings }`) and show to no other reader (Gap `org setting <name> = <value> (no recording covers it)`).
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe`: An SObject type. Flags that are false and values that are null are left out. The schema's object files (docs/explanation/design/project.md) have this shape and the facts only a schema build needs, which is why the field type is a parameter.
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe.partial`: A field not listed may exist: a standard object built from source, or an object whose EntityParticle rows could not be read.
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe.missingFromStandard`: A standard object the source customizes and the standard schema lacks: a run that reaches it is a Gap (docs/explanation/design/project.md); `check` lists it as missing.
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe.partialChildren`: Only some child relationships are listed (built from source, where the platform's are unknown): a name not listed may be one.
- `packages/apex/model/src/sobject-schema.ts`, `RecordType.unassigned`: A record type the running user cannot use, as the access view marks it (case dml/503).
- `packages/apex/model/src/sobject-schema.ts`, `RecordType.unstated`: A record type of source, for an administrator of a project whose Admin profile lists none: an insert may name it, and is given no record type it does not name, as the org does after a plain deploy (case dml/503). Whether the org's admin assigns it is unknown.
- `packages/apex/model/src/sobject-schema.ts`, `DuplicateRule.filtered`: The rule has other conditions on which records it checks (an operation such as `within`). They are not kept: such a rule is a gap.
- `packages/apex/model/src/sobject-schema.ts`, `DuplicateFilterOperation`: The operations of a duplicate rule's filter that the org's metadata allows and a recording covers (`within` is not one of them).
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.inlineHelpText`: The field's help text; a field of source without one has none (case describe/101). The standard schema does not carry it.
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.fromSource`: The field's describe is its source's, so no `inlineHelpText` means no help text.
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.formulaTreatBlanksAs`: How the formula reads blank number fields: as 0 or as blank. The describe does not say; the schema reads it from the Tooling API (CustomField.Metadata.formulaTreatBlanksAs) or from source. Missing when it could not be read, which is read as BlankAsBlank, the org's default.
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.rollup`: A roll-up summary field (docs/explanation/design/data.md): SOQL computes its value from the child rows when it reads it. The describe says only `calculated`; the schema reads this from the Tooling API (CustomField.Metadata.summary*) or from source.
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.lookupFilter`: A required lookup filter: a save is refused when the record the lookup names does not meet it. The schema reads it from source.
- `packages/apex/model/src/sobject-schema.ts`, `FieldDescribe.displayFormat`: An auto number's display format (`REF-{000000}`), from source; the describe does not say. Without it the number has no known value.
- `packages/apex/model/src/sobject-schema.ts`, `OrgSchema.mayBeType`: Whether a written type name may name a type of the org (an SObject, a platform type or an Apex class); false only when certain (docs/explanation/design/language.md).
- `packages/apex/model/src/sobject-schema.ts`, `OrgSchema.sobject`: The describe of an SObject type by case-insensitive name; undefined if the org has none, or it is not known (docs/explanation/design/language.md). `describing`: the caller only describes it, so an object the standard schema lacks is no Gap.
