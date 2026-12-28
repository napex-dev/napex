# What the project, schema and seed say is all a run knows; what is missing is a Gap

## Context

A runtime is built from class sources, the org's schema, seed and setup records, and fakes for managed packages.

## Decision

Namespaced classes answer to `ns.Name`, a class under a managed package's namespace is a fake for its stub, and a signature-only package class runs as a stub. A standard object the schema lacks, or a field a partial describe lacks, is a Gap when reached.

## Consequences

With the org's type names an unknown type is a compile error. A fake extends its package stub implicitly and may declare constructors the package does not list.

## In the code

- `packages/apex/interpreter/src/index.ts`, `Runtime.loadClass`: Loads a class from .cls source. Throws ApexSyntaxError on parse errors. A class under a namespace also answers to "ns.Name"; under a managed package's namespace it is a fake for the package stub of that name (docs/explanation/design/project.md). `apiVersion` is the class's own; a method the platform removed after it still compiles there.
- `packages/apex/interpreter/src/index.ts`, `reached`: A describe a run reaches: one of a standard object the schema lacks is a Gap naming it, whatever the code does with it.
- `packages/apex/interpreter/src/index.ts`, `RuntimeOptions.orgTypes`: The org's type names, from its schema: with them, an unknown type name is a compile error (docs/explanation/design/language.md).
- `packages/apex/interpreter/src/index.ts`, `RuntimeOptions.setupData`: The org's setup records (docs/explanation/design/project.md): OrgWideEmailAddress, EmailTemplate. Every run sees them, test methods without SeeAllData too. A seed record with the same Id replaces one.
- `packages/apex/interpreter/src/index.ts`, `runtimeFactory.schema`: The schema as running code reaches it: the checker's, with the describes of missing standard objects refused.
- `packages/apex/interpreter/src/program/classes.ts`, `nativeBase.ext`: A fake extends its package stub implicitly (docs/explanation/design/project.md).
- `packages/apex/interpreter/src/calls/construct.ts`, `construct.at`: A fake's own constructor skips a stub constructor that does nothing, so it may declare one the package lists none like.
- `packages/apex/interpreter/src/calls/invocable.ts`, `invocableOf`: A managed package's class that has only signatures runs as a stub (docs/explanation/design/project.md): the flow's action says it is invocable, it takes the inputs, gives no outputs and the interview goes on. A fake with an @InvocableMethod replaces it, being a user class found above.
- `packages/apex/interpreter/src/calls/places.ts`, `sobjectPlace`: A field of an SObject, or a parent record by relationship name. The type checker reports names the object does not have; one that reaches the runtime is a gap (a partial describe).
