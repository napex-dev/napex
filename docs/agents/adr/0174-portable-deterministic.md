# The harness gives the same result on every checkout and operating system

## Context

Cases are run from several worktrees and on Windows, macOS and Linux.

## Decision

Case ids use forward slashes, the parse cache is shared and keyed by source, path and parser version, and deploy zips are byte-for-byte repeatable. Tests pick tools and data that hold on each system.

## Consequences

A change that puts a system-specific path, a timestamp or a checkout path into ids, keys or zips breaks this.

## In the code

- `packages/conformance/src/kinds.ts`, `listCases`: With `/` on every system: the known gaps, the platform layer's tables and the reports name cases so.
- `packages/conformance/src/local/parse-cache.ts`, `cacheCaseParses`: Turns the parse cache on for a run of cases. One folder serves every checkout: a key holds the source, its path under the cases folder and the parser's version, so worktrees share entries and never read a stale one.
- `packages/conformance/src/scratch-orgs/zip.ts`, `DOS_DATE`: 1 January 1980, the first date the format can hold: the same files always give the same bytes.
- `packages/conformance/src/local/parse-cache.test.ts`: Setting the cache again drops what this process holds, so the parses come from the folder.
- `packages/conformance/src/record/recorder.test.ts`: Windows has no `unzip`, and its own tar reads zips. It is named by its path: Git's GNU tar, which does not, may come first on PATH.
- `packages/conformance/src/record/recorder.test.ts`: tar has no test of an archive: there the reading above is the check.
- `packages/apex/values/src/dates/date-zones.test.ts`, `change`: Hebron went to summer time at 00:01 local time, not on a quarter of an hour.
