# The live org runs in a worker thread that the host can stop and replace

## Context

Apex may run for a long time or never end, and one org has one user and one callout mock at a time.

## Decision

Requests run one at a time in a worker. Each names its caller, queued jobs run before the caller changes, and a worker that does not answer a stop is replaced with one that starts from the seed data.

## Consequences

The page server stays responsive, and anything that must not wait behind Apex is remembered on the host side.

## In the code

- `packages/lightning/preview/src/org/questions.ts`, `OrgEvents.jobs`: Jobs that ran because the next call was another user's, or answered its callouts another way.
- `packages/lightning/preview/src/org/questions.ts`, `Caller`: Who a call runs as and what answers its callouts. Both belong to the page that calls, not to the server.
- `packages/lightning/preview/src/org/questions.ts`, `PreviewOrg.stop`: Stops the request with this number, if it still runs: it is rolled back, and earlier data stays.
- `packages/lightning/preview/src/org/questions.ts`, `answerer`: Asks a live org, which has one user and one callout mock at a time: each request that names a caller sets both first. Jobs still queued run before that, as the user whose call queued them.
- `packages/lightning/preview/src/org/questions.ts`, `inlineOrg`: An org on this thread, for a host whose Apex always ends: a test's stand-in.
- `packages/lightning/preview/src/org/orgworker.ts`: Told again with each request, which answers with the reason.
- `packages/lightning/preview/src/session/calls.ts`, `Calls.userFor`: Who a page calls as. Remembered until the code or the data changes, so a page does not wait behind running Apex.
- `packages/lightning/preview/src/session/index.ts`, `previewSession.reload`: What runs now is the old code, and may be why it was edited.
- `packages/lightning/preview/src/session/index.ts`, `previewSession.reload`: A reload first runs the queued jobs on the old code; their reports wait for this.
- `packages/lightning/preview/src/org/workerorg.ts`, `OrgSource`: How the worker opens the org: a module that exports `openOrg(data): LiveOrg`, and the data it takes.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg.flag`: The number of the request to stop, read by the interpreter as it runs.
- `packages/lightning/preview/src/org/workerorg.ts`, `start.made.resourceLimits`: Apex allows 1,000 nested calls; the main thread gets that from --stack-size.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg.start`: Each queued job has the limit to itself, and so has what the request does after them.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg.started`: When the call or job now running began, written by whichever side began it. A host that was busy hears of a job late, so its timer reads this before it stops anything.
- `packages/lightning/preview/test/robust.test.ts`, `request`: A connection per request: the test and the server share one event loop, so a stall lets the server's keep-alive run out while `fetch` still holds the connection, and the next request is reset.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg.withReason`: A stopped call or job says why it was stopped, which only this side knows.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg.replace`: The worker is gone or will not answer: a new one, which starts from the seed data.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg.stop`: Apex looks at the flag at every loop and call; what does not (a huge query, a regular expression) is ended with its thread.
- `packages/lightning/preview/src/org/workerorg.ts`, `workerOrg`: Started now, so the project is open by the first call.
