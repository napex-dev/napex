# Architecture

Napex is a TypeScript monorepo of npm workspaces under `packages/`. It runs directly from source: Node erases the types as it loads each file. There is no build step and no loader, so the source uses only erasable TypeScript (no enums, no parameter properties) and imports name the `.ts` file; `erasableSyntaxOnly` in `tsconfig.json` checks the first.

## The pipeline

```mermaid
flowchart TD
    subgraph project ["@napex/project"]
        cfg["sfdx-project.json<br/>.napexrc flags"] --> load["openProject<br/><sub>finds classes, reaches only what code uses</sub>"]
    end
    load --> parser["@napex/parser<br/><sub>apex-parser → Napex AST, cached on disk</sub>"]
    parser --> types["@napex/types<br/><sub>Checker: certain compile errors</sub>"]
    types --> runtime["@napex/runtime<br/><sub>Interpreter</sub>"]
    stdlib["@napex/stdlib<br/><sub>native classes, SOQL engine, org store</sub>"] -->|plugins| runtime
    managed["@napex/managed<br/><sub>package stubs and fakes</sub>"] -->|plugins| runtime
    mirror["@napex/mirror<br/><sub>standard schema</sub>"] --> project
    project --> types
    project --> stdlib
    runtime --> cli["@napex/cli<br/><sub>run · test · gaps · check · preview</sub>"]
    project --> preview["@napex/preview<br/><sub>component preview in the browser</sub>"]
    preview --> cli
```

## Packages

| Package | Owns |
| --- | --- |
| `cli` | The `napex` command, its human and `--json` output, and the parallel test runner |
| `preview` | The component preview ([ADR 0051](adr/0051-a-component-is-previewed-live-over-the-seed-data-with-each-call-real-or-mocked.md)): the server for this machine, the LWC compiler and base components, the side panel, the browser stand-ins for `lightning/*` and `@salesforce/*`, the log and hot reload. It calls Apex through a `LiveOrg` in a worker thread (`workerorg.ts`), stopped through a shared flag the interpreter reads on loops and calls (`runtime/src/interpreter/stop.ts`) |
| `parser` | Turns Apex source into Napex's own AST, through `@apexdevtools/apex-parser`. Holds the parse cache |
| `types` | The type checker. Resolves names and types and reports compile errors |
| `runtime` | The interpreter: values, frames, statements, expressions, exceptions, the native class registry |
| `plugin-api` | The public contract for plugins: values, errors, SObject describes, queries, Ids |
| `stdlib` | The standard library as plugins: `System`, collections, `Database`, SOQL, `JSON`, `Schema`, `Http`, `Crypto`, dates, triggers, async and more |
| `formula` | A vendored formula engine (MIT) that computes formula fields |
| `mirror` | The schema format, the standard schema that ships with Napex, and the reader that turns source files into schema ([ADR 0029](adr/0029-source-first-the-standard-schema-plus-source-no-org-mirror.md)) |
| `org-reader` | Maintainer tooling, not used by the CLI: reads an org's describes into the schema format, to build the standard schema and the conformance org data |
| `managed` | Reads managed package signatures and turns them into stubs and fake templates |
| `sf` | Runs the Salesforce CLI, for the few commands that read an org, and reads why it failed |
| `project` | Opens the sfdx project: sources, the project schema (standard schema plus source), `.napexrc` flags, setup records, packages, caches, reachability |
| `conformance` | Runs conformance cases locally and records them in scratch orgs. Holds the cases |
| `docs` | Builds the index of Salesforce's guides in the user cache and looks names up in it ([ADR 0048](adr/0048-the-documentation-is-read-before-the-org-is-asked.md)) |

## Core classes and modules

Three classes hold the core: `Interpreter` (`runtime`), `Checker` (`types`) and `Mapper` (`parser`). Each core class owns its state, its public entry points and the dispatch `switch` over statements and expressions. Nothing else lives there.

All other logic is a free function in a sibling folder (`interpreter/`, `checker/`, `map/`) that takes the instance as its first parameter:

```ts
// packages/runtime/src/interpreter/operators.ts
export function binaryOp(rt: Interpreter, e: BinaryExpr, frame: Frame): Value { ... }
```

The first line of each module states the concern it owns. To find where something goes, read those lines:

```sh
head -1 packages/runtime/src/interpreter/*.ts
```

Several agents edit the repository in parallel, so changes land in the smallest module that owns them. That keeps merge conflicts rare. [CONTRIBUTING.md](../CONTRIBUTING.md) lists the rules.

## The live org

A component preview keeps one org alive across a component's calls ([ADR 0051](adr/0051-a-component-is-previewed-live-over-the-seed-data-with-each-call-real-or-mocked.md)). `openLiveOrg` (`project/src/live.ts`, contract in `live-org.ts`) runs each call and each queued job as a transaction (`runtime/src/interpreter/transaction.ts`): the carried run states of the last one that succeeded are copied in, as a test method gets `@TestSetup`'s, and are kept only if it succeeds, which is the rollback; the Id counters are the live org's own, so no rollback rewinds them. A cached value is rebound to the transaction that reads it (`stdlib/src/cache-carry.ts`, `runtime/src/interpreter/adopt.ts`). What crosses to the component is in `stdlib`: values (`aura-values.ts`) and errors (`aura-errors.ts`). A job that fails rolls back, and a transaction of its own then marks its `AsyncApexJob` row Failed. A reload opens the project again and lays what transactions changed over the new seed (`stdlib/src/record-carry.ts`).

## Plugins

A plugin registers native classes through the same API that the standard library uses:

```ts
import { definePlugin, string } from '@napex/plugin-api';

export const userInfoPlugin = definePlugin({
  name: 'stdlib/userinfo',
  register(r) {
    r.defineClass('UserInfo', {
      namespace: 'System',
      statics: {
        getUserId: [{ params: [], returns: 'Id', impl: () => string(RUNNING_USER_ID) }],
      },
    });
  },
});
```

`defineClass` takes static methods, instance methods, constructors and a superclass. An array of methods declares overloads. Names are case-insensitive, as in Apex. The SOQL engine is a plugin too, registered with `defineQueryEngine`.

The standard library registers one plugin per line in `packages/stdlib/src/index.ts`, so parallel changes don't collide.

## Key design decisions

| Topic | Decision |
| --- | --- |
| Truth | Scratch orgs are the oracle ([0001](adr/0001-scratch-orgs-are-the-oracle.md)) |
| Values | One reference value kind; collections are native classes ([0004](adr/0004-object-values-and-collections-as-plugins.md)) |
| Exceptions | Apex exceptions are objects carried by one TypeScript error ([0005](adr/0005-exceptions-are-objects-carried-by-one-ts-error.md)) |
| Type checking | Report only what is certain ([0006](adr/0006-the-type-checker-reports-only-what-it-is-sure-of.md)) |
| Data | One in-memory org per run; each test method is a run of its own ([0011](adr/0011-dml-runs-against-an-in-memory-org-per-run.md), [0013](adr/0013-each-test-method-is-a-run-of-its-own.md)) |
| Triggers | Run inside DML, on copies of the rows ([0016](adr/0016-triggers-run-inside-dml-on-copies-of-the-rows.md)) |
| Async | Jobs run at `Test.stopTest`, in the same run ([0015](adr/0015-async-jobs-run-at-stoptest-in-the-same-run.md)) |
| Speed | Parse lazily, cache parsed files ([0018](adr/0018-lazy-parse-and-a-parse-cache.md)) |

All decisions are in [the decision record index](adr/).
