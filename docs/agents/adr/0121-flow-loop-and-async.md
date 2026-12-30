# Only the paths and positions the org runs in a test are kept

## Context

Scheduled and asynchronous paths of an after-save flow leave no record at Test.stopTest, and a loop can be entered again.

## Decision

scheduledPaths is deliberately not read. A loop's position is null again after its last item so that it starts over.

## Consequences

Adding scheduled paths would run work that the org does not run in tests or anonymous Apex.

## In the code

- `packages/flow/src/running/compile.ts`, `compiledFlow`: Only the start's own connector is a path that runs. A scheduled path of an after-save flow (Run Asynchronously or timed) never runs in a test or in anonymous Apex: the org shows no record of it at Test.stopTest (cases tests/Tst_FlowAsync, dml/220), and flows triggered on a schedule are not record flows at all. So `scheduledPaths` is deliberately not read.
- `packages/flow/src/elements/loop.ts`, `compileLoop`: The item is the loop's own automatic variable, named like the element. The position is a slot of the frame, null before the first item and again after the last, so a loop entered again starts over. A loop that names a variable of the flow for its item is not built, and stops also when nothing reads that variable (Gap `Loop with assignNextValueToReference`).
