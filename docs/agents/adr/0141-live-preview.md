# A live org keeps its state between transactions and carries it across code reloads

## Context

A component preview makes many calls over one store while the user edits code, and jobs queued by one version of the code cannot run on the next.

## Decision

Id counters are never rewound, setup Ids are kept by record name, chosen user and callout mock survive reload and reset, and queued jobs run before a reload replaces the code.

## Consequences

A job chain that queues itself is cut off at a limit and reported. A failed job is marked Failed in a transaction of its own so nothing polls it forever.

## In the code

- `packages/project/src/live/live-jobs.ts`, `JOBS_AT_ONCE`: The most jobs one `runJobs` runs: a chain that queues itself leaves the rest waiting.
- `packages/project/src/live/live-transactions.ts`, `liveTransactions.markFailed`: After a failed job's rollback: a transaction of its own that shows it Failed, so that nothing polls it forever.
- `packages/project/src/live/live-jobs.ts`, `liveJobs.drain`: What is still queued waits: it was not what the host asked to stop.
- `packages/project/src/live/live-org.ts`, `CallOutcome`: What a call came to. A Gap is never an error of the Apex. A method that returns nothing answers null.
- `packages/project/src/live/live-org.ts`, `LiveOrg.setUser`: Who later calls run as, and the jobs they queue; undefined is the user of the project flags. A job already queued keeps the user of the call that queued it. Kept across reload and reset. Refused with a message when the choice names what is not there.
- `packages/project/src/live/live-org.ts`, `LiveOrg.setCalloutMock`: The `HttpCalloutMock` class of the project that answers callouts of later calls and the jobs they queue; undefined answers none. A job already queued keeps the mock of the call that queued it. Kept across reload and reset.
- `packages/project/src/live/live-setup-ids.ts`, `underKnownIds.names`: A record is named by its developer name or name, else by all it holds; a reference in either reads as the record it names.
- `packages/project/src/live/live-user.ts`, `localId`: An Id of the user range setup.ts and DML leave free: the run's own user is number 1.
- `packages/project/src/live/live-user.ts`, `userName`: A seeded row may lack the Name the org would compose.
- `packages/project/src/live/live-user.ts`, `previewUserIn.held`: Read off the setup rows as source gives them: a permission the schema has no field for is still one the user has.
- `packages/project/src/live/live.ts`, `Loaded.runtimes`: A runtime with what each called class reaches, by lowercase class name; '' has no code, for reading records.
- `packages/project/src/live/live-transactions.ts`, `liveTransactions.states`: What the last committed transaction left; undefined before the first one, and after a reload until the next.
- `packages/project/src/live/live-transactions.ts`, `liveTransactions.snapshot`: What transactions had changed at the last reload, until a transaction on the new code commits it.
- `packages/project/src/live/live-transactions.ts`, `liveTransactions.ids`: The Id counters: no rollback rewinds them.
- `packages/project/src/live/live-transactions.ts`, `liveTransactions.cachedTypes`: The types Platform Cache holds values of, which a transaction loads to read them.
- `packages/project/src/live/live.ts`, `openLiveOrg.runtimeFor`: With every trigger of the project, as a save of any object may run one, and what they, the class and the cached types reach.
- `packages/project/src/live/live.ts`, `openLiveOrg.chosen`: The chosen user as the org's records are now: an edit or a reset can take away what the choice names.
- `packages/project/src/live/live.ts`, `openLiveOrg.reload`: Queued jobs run on the code that queued them, before it goes.
- `packages/project/src/live/live.ts`, `openLiveOrg.reload`: A chain that queues itself never ends: what is left cannot run on the new code.
- `packages/project/src/run/ports.ts`, `connectedPorts`: The one place the ports of a run are connected: tests, anonymous Apex, conformance, the live org and the preview take them from it.
- `packages/project/src/run/commit.ts`, `commitTransaction`: What a committed org does at a commit, beside keeping the run states: a live org and a case of several transactions.
