# Architecture

Napex is a TypeScript monorepo of npm workspaces under `packages/`. It runs directly from source: Node erases the types as it loads each file. There is no build step and no loader, so the source uses only erasable TypeScript (no enums, no parameter properties) and imports name the `.ts` file; `erasableSyntaxOnly` in `tsconfig.json` checks the first.

## Packages

Two folders group packages: `apex` holds the language and `lightning` what a component sees. A package is named after its folder: `packages/apex/values` is `@napex/apex-values`.

| Package | Owns |
| --- | --- |
| `org` | The simulated org, which knows no Apex runtime: records, formulas, access, querying, saving and jobs, each its own entry (`@napex/org/records`) |
| `apex/parser` | Turns Apex source into Napex's own AST, through `@apexdevtools/apex-parser`. Holds the parse cache |
| `apex/type-checker` | The type checker. Resolves names and types and reports compile errors |
| `apex/interpreter` | Runs Apex: compiles it to closures, holds the loaded program and each run of it, the native class registry |
| `apex/classes` | What Apex code can call: thin adapters over the org. `apex/classes/apex-host` answers the org's ports with a running program's context |
| `apex/values` | Apex's strings, dates, numbers, regex and collections, which know no org |
| `apex/model` | What every part shares: Apex values, errors, Ids, SObject describes, parsed queries, and the contract of a native class |
| `flow` | Compiles a Flow to closures and runs its interviews, through the ports a program fills |
| `formula` | A vendored formula engine (MIT) that computes formula fields |
| `schema` | The schema format, the standard schema that ships with Napex, and the reader that turns source files into schema ([Project design](../explanation/design/project.md)) |
| `lightning/preview` | The component preview ([Preview design](../explanation/design/preview.md)): the server for this machine, the LWC compiler and base components, the side panel, the browser stand-ins for `lightning/*` and `@salesforce/*`, the log and hot reload. Its parts are folders of `src`: `server`, `session` (what a running preview holds), `states`, `modules` (compiling) and `org`. What the preview asks the live org is declared once, in `org/questions.ts`; `org/workerorg.ts` asks it of a worker thread, stopped through a shared flag the runtime reads on loops and calls (`interpreter/src/run/stop.ts`) |
| `lightning/data` | The UI API of a live org: record types, picklists, layouts, field access on writes. `project/src/live` hands it the sources and the API version |
| `project` | Opens the sfdx project: sources, the project schema (standard schema plus source), `.napexrc` flags, setup records, packages, caches, reachability, and the one module that connects a run's ports. A folder for each: `open`, `setup`, `run`, `check` (a check of the project, the retrieval of what is missing and the gap scan), `testing` (the parallel test runner, coverage and covering tests) and `live`; the last three have entries of their own, and `run` and `test` load neither `check` nor `live` |
| `cli` | The `napex` command: each command reads its flags, calls one thing and writes the answer as terminal text, JSON, JUnit or LCOV. Also `napex docs`: the index of Salesforce's guides in the user cache ([Principles design](../explanation/design/principles.md)) |
| `real-org` | Reads a real org through the Salesforce CLI: its describes into the schema format, for the standard schema and the conformance org data, and a managed package's signatures for `napex package add` |
| `conformance` | Runs conformance cases locally and records them in scratch orgs. Holds the cases |

## Parts and imports

A **part** is a folder or package with one **entry**, its `index.ts`. Imports go down only, in the order of `scripts/import-order.json`; parts of one layer do not import each other. A lower part that needs a higher one declares a **port**, and `project` connects it, as with the flow runner.

`npm run check:structure` refuses an import up or sideways, one around an entry, a cycle outside one recursive walk of a tree, two files of one name in a package and a folder name that says nothing. It has no list of exceptions.

`org` declares what it needs of its caller (`OrgHost` and its other ports) and takes plain values; `apex/classes/src/apex-host` is the adapter from a `NativeContext`.

## The live org

A component preview keeps one org alive across a component's calls ([Preview design](../explanation/design/preview.md)). `openLiveOrg` (`@napex/project/live`, contract in `project/src/live/live-org.ts`) runs each call, UI API request and queued job as a transaction (`interpreter/src/run/transaction.ts`). One owner, `liveTransactions` (`project/src/live/live-transactions.ts`), holds what is committed, and starts and finishes them all: the carried run states of the last one that succeeded are copied in, as a test method gets `@TestSetup`'s, and are kept only if it succeeds, which is the rollback; the Id counters are the live org's own, so no rollback rewinds them. A cached value is rebound to the transaction that reads it (`org/src/records/run/platform-cache/carry.ts`, `interpreter/src/run/adopt.ts`). What crosses to the component is in `apex-classes`: values (`aura-values.ts`) and errors (`aura-errors.ts`). A job that fails rolls back, and a transaction of its own then marks its `AsyncApexJob` row Failed. A reload opens the project again and lays what transactions changed over the new seed (`org/src/records/store/record-carry.ts`).

## The preview's interface

The pages around a previewed component are a React app with [shadcn](https://ui.shadcn.com) components in `packages/lightning/preview/ui` ([docs/explanation/design/preview.md](../explanation/design/preview.md)). The frame the component runs in is plain JavaScript in `packages/lightning/preview/src/client`.

- `napex preview` builds the interface when it is missing or older than its source. After a change, start the preview again.
- `npm run test:browser` drives it in Chromium (`npx playwright install chromium` once). CI runs it on `main`, after the merge, and a release runs it before it pushes or publishes.
- Take a control from shadcn before writing one, and a colour from the tokens in `packages/lightning/preview/ui/ui.css`.

## Native classes

A file defines its native classes with `defineNativeClasses` and `defineClass` from `@napex/apex-model`; the SOQL engine is registered the same way (`defineQueryEngine`). `builtInClasses` (`packages/apex/classes/src/index.ts`) lists them all.

The decisions that hold are in [docs/explanation/design](../explanation/design/index.md).
