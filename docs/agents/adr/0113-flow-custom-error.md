# A Custom Error keeps its messages on the interview and the flow goes on

## Context

The org runs the elements after a Custom Error and reports one message per field.

## Decision

Messages are stored on the frame by field, a later one replacing an earlier one.

## Consequences

Ending the interview at the element would skip work the org does.

## In the code

- `packages/flow/src/elements/custom-error.ts`, `compileCustomError`: The element keeps its messages on the frame and the interview goes on along its connector: what follows still runs (case dml/369). An interview has one message for the record and one for each field: a later one takes the place of an earlier one (case dml/364).
