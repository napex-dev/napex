# A flow is parsed once per file into a read-only definition shared by every run

## Context

A flow's name belongs to the org, not to an object, and flows of any status compile and start by name. Before-delete flows have no record trigger type.

## Decision

Definitions are cached by path and stamp and are deeply frozen. Record-triggered runs require status Active.

## Consequences

Callers may rely on getting the same object while the file is unchanged and must not change it.

## In the code

- `packages/schema/src/automation/flow-definitions.ts`, `parsed`: Parsed files by path: the definition is the same object for every caller while the file is unchanged.
- `packages/schema/src/automation/flow-definitions.ts`, `flowDefinitionsUnder`: The flows of the tree, by lowercase API name, whatever their status: `Flow.Interview.<Name>` of a Draft or Obsolete flow compiles and starts in the org (case core/044), while record-triggered runs need status Active. A file later in the tree's order replaces one of the same name.
- `packages/schema/src/automation/flows.ts`, `recordFlowsOf.on`: A before-delete flow has no record trigger type: it runs on delete.
- `packages/schema/src/layering/layering.ts`, `SourceRead.flowNames`: Every flow in the folder, whatever its status, type or object: a flow's name is the org's, not an object's.
