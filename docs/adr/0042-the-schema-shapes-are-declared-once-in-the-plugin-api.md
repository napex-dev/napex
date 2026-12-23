# The schema shapes are declared once, in the plugin API

The describe of an object and its fields, the rules of a save, and the question "what does the org have" were declared in two or three places: `mirror/src/format.ts` and the plugin API for the shapes, `OrgTypes` (types) and `OrgSchema` (plugin-api) for the schema, with the runtime relisting the schema method by method. A new fact had to be added to each, and nothing reported a difference.

Every shape is declared in `packages/plugin-api/src/sobject-schema.ts`. The mirror extends a shape only with facts that the project schema build reads and no plugin does: `SObjectSchema` adds activities, history, the external sharing model and the Apex sharing reasons; `FieldSchema` and `PicklistEntry` add `digits`, `htmlFormatted`, `restrictedDelete`, `controllerName` and `validFor`. The describe types take their field and picklist types as parameters, so the mirror extends them without declaring a shared member again. The mirror files on disk are unchanged.

`OrgSchema` is the one interface of an org's schema. Every member is required, because every real caller (the project schema, the conformance schema) has it; `hidesFields` is optional, as only a recorded org's schema sets it. A layer that changes one answer spreads the schema and replaces that member.

## Considered options

- **Keep the file format and the plugin interface as two declarations.** Rejected: they are separate contracts on paper, but they changed together (24 of the format's 38 commits touched both).
- **Optional members, so a test states only what it needs.** Rejected: each caller then repeats a default. Tests state only what they need through `syntheticSchema` (`packages/plugin-api/test/org-kit.ts`, docs/adr/0045) instead.

## Consequences

- `OrgTypes` in docs/adr/0009 and 0010 is now `OrgSchema`.
- A fact a plugin starts to read moves from the mirror's interface to the plugin API's.
- `SObjectDescribe` stays an interface with literal keys, so a mapped type can name every attribute (docs/adr/0041).
