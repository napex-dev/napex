# Browser tests share one preview per worker and reset its data

## Context

Starting a preview and compiling base components is slow, above all on CI.

## Decision

Each worker keeps one server, data is reset between tests, and opening a page allows a long first wait.

## Consequences

Tests must not depend on saved state or on the log of earlier tests.

## In the code

- `packages/lightning/preview/e2e/preview.ts`, `test.clean`: What a test clicked is not the next one's: the data is the seed's and no state is saved.
- `packages/lightning/preview/e2e/preview.ts`, `open`: Opens a component's page and waits for its component to be there. A worker's first one compiles the base components, which a CI machine takes long over.
- `packages/lightning/preview/e2e/preview.ts`, `serve`: Stopped from a fixture: what follows a test that timed out does not run, and the server would stay.
- `packages/lightning/preview/e2e/probe.spec.ts`, `trackPending`: A pause of the probe ends when the frame has nothing pending: no request unanswered or being read and no timer of a second or less, seen after a frame is drawn. Longer timers are toasts and notes that end by themselves. A stretch without requests is not the same: a loaded machine can starve the page for longer than any stretch chosen.
- `packages/conformance/org/main/default/lwc/sbProbe/sbProbe.js`, `nextSecond`: A record's `LastModifiedDate` counts in seconds. Two writes of one value within a second give a wire equal data, and it says nothing, in the preview as in the org. So each write waits for the second to turn.
