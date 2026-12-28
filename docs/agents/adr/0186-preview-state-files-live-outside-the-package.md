# Preview states are JSON files at the project root

## Context

States are written by hand or from the interface and must not be deployed to an org.

## Decision

They live in napex-preview/, outside the package directories, and are checked with line numbers. The folder is polled rather than watched because it may not exist and editors replace files.

## Consequences

A state file that cannot be used is reported and left unchanged.

## In the code

- `packages/lightning/preview/src/states/states.ts`, `STATES_FOLDER`: The folder of the state files, at the project's root: outside the package directories, so nothing deploys it.
- `packages/lightning/preview/src/states/states.ts`, `Mock`: What answers instead of the org. With `delay` alone the real Apex answers, that much later.
- `packages/lightning/preview/src/states/states.ts`, `lineFinder`: Finds lines by the syntax tree, which JSON.parse does not give.
- `packages/lightning/preview/src/states/states.ts`, `syntaxLine`: JSON.parse says no position for every fault, so it is the first line the text is already wrong by.
- `packages/lightning/preview/src/states/states.ts`, `syntaxLine`: An error at the end only says that the text is not done yet.
- `packages/lightning/preview/src/states/states.ts`, `watchStates`: Reports the components whose state file was made, saved or removed. The folder is looked at, not watched: it need not exist yet, and an editor replaces files.
