# A flow construct with no recorded behaviour raises a Gap only where its value or effect is needed

## Context

A test must not fail on code it does not reach, and a census run must get past a Gap.

## Decision

Storing an unsupported automatic output is allowed and reading it raises the Gap. In a census run an interview that meets a Gap ends, and a batch that meets one does nothing.

## Consequences

Raising earlier would fail tests that never use the value.

## In the code

- `packages/flow/src/resources/automatic-output.ts`, `UNRECORDED`: What a slot holds for an output the method did not return, or of an Apex type whose stored value no recording gives: reading it raises it, storing it never does (Gap `reading <output>, an output the org's recordings do not pin down`).
- `packages/flow/src/elements/custom-error.ts`, `compileCustomError.run`: Started from Apex, the org ends the run with a numbered System.UnexpectedException.
- `packages/flow/src/running/scheduler.ts`, `runElement`: An element's step. In a census run (docs/explanation/design/tests.md) an element that met a Gap ends its interview.
- `packages/flow/src/running/scheduler.ts`, `performBatch`: A batch's work. In a census run a batch that met a Gap does nothing, and its interviews go on.
