# Results follow conformance recordings, and unrecordable behaviour is pinned by unit tests

## Context

Some behaviour cannot be recorded: the org refuses to deploy it, values keep changing, or it was seen in a one-off sandbox send. Results are compared with what was recorded from a real org.

## Decision

Unit tests cover it and the evidence is stated; counts only the org can make report 0 usage. RunResult has the shape of a recording.

## Consequences

These tests are the only guard for that behaviour. Changing its shape affects conformance checking.

## In the code

- `packages/apex/interpreter/src/index.ts`, `RunResult`: The outcome of running anonymous Apex. Same shape as a conformance recording.
- `packages/org/src/saving/email/email.test.ts`, `owaDescribe`: Evidence: recorded in a one-off sandbox send, 2026-12-19 (one-off send, docs/explanation/design/principles.md), not the scratch recorder.
- `packages/flow/src/elements/elements.test.ts`: The org refuses to deploy these (case dml/231 notes the deploy errors), so no case can hold them.
- `packages/apex/classes/src/system/org-limits.test.ts`: Counts that change from one read to the next in the org report 0 usage (case limits/017 records what holds).
- `packages/org/src/saving/checks/save-checks.test.ts`: The org refuses to deploy it ("Filter logic for matching rules cannot use the NOT operator"), so no recording says what it would mean (Gap `NOT in the filter logic of the matching rule <rule>`).
