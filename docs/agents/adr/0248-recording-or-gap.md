# New behaviour has a recording or stops with a Gap

## Context

The documentation and an agent's own reading could settle what the org does. Answers without evidence went into the code and reached a release, where a test that passed locally said nothing about the org.

## Decision

New behaviour has a recording, or it stops with a Gap. Documentation tells what to record and is not evidence. The preview's data and outcomes follow the rule; its appearance does not. The rule and what stands outside it are in docs/explanation/design/principles.md.

## Consequences

It is hard to reverse, since every Gap raised under it was once an answer or could have been one. A test or a yardstick suite may stop on a Gap where it passed before. Recording must be open to any agent, so recording runs take turns through a lock per org.

## In the code

- `packages/conformance/src/scratch-orgs/pool.ts`, `inPoolTurn`: Keyed by the org's Id, so two aliases of one org share a turn. It does not hold back a deploy made by hand.
- `packages/project/src/open/machine-lock.ts`, `tryLock`: An exclusive SQLite transaction is a file lock the system drops with the process, which a file holding a process id cannot do without a race. The `.holder` file beside it only words the wait message and may be stale.
- `packages/project/src/open/machine-lock.ts`, `sqlite`: Node warns that SQLite is experimental, which would stand in the output of every `napex test`.
- `packages/project/src/open/machine-lock.ts`, `LOCK_DIR`: Not under `NAPEX_CACHE_DIR` or the temporary folder, which differ between tests and agents, so their runs would not see each other.
