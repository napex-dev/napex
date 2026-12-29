# A run is compared with a recording only on what the org can be expected to reproduce

## Context

The org assigns its own record Ids, holds triggers of other cases and reports coverage rows with no lines in them.

## Decision

Ids are masked by key prefix and order of appearance, including the 15-character Ids in some messages. Coverage keeps only the case's own units and treats a unit with no covered line as optional.

## Consequences

Masking and filtering are part of the check. Loosening or tightening them changes which differences count as regressions.

## In the code

- `packages/conformance/src/record/coverage.ts`, `recordCoverage`: What the org counted when the case's test class last ran. A line is covered when any of its methods ran it. Only the case's own classes and triggers are kept: the org also holds the triggers of other cases.
- `packages/conformance/src/record/coverage.ts`, `compareCoverage`: How a run's coverage differs from the recorded one, unit by unit. A unit the run covered no line of may be left out.
- `packages/conformance/src/script-case.ts`, `maskIds`: A run's record Ids replaced by `<Id 001 #1>`: key prefix, and the order the Id first appeared in the run, so the same Id twice still compares equal but the org's Ids and the local ones need not (docs/explanation/design/data.md).
- `packages/conformance/src/script-case.ts`, `maskIds.mask`: Some org messages name a record by its 15-character Id: a duplicate assignment's assignee (sobjects/109), an email's target (messaging/122).
- `packages/conformance/src/script-case.ts`, `maskIds`: The size in `Apex heap size too large` is masked too: Napex approximates it ([0252](0252-approximated-heap.md)). Cases run with `--heap strict`.
- `packages/conformance/src/record/coverage.test.ts`: The org has a row for an enum a test touches, with no line in it.
- `packages/conformance/test/mask-ids.test.ts`: Ids the scratch org gave (a probe run).
