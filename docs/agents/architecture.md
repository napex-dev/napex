# Architecture

Napex is a TypeScript monorepo of npm workspaces under `packages/`. It runs directly from source: Node erases the types as it loads each file. There is no build step and no loader, so the source uses only erasable TypeScript (no enums, no parameter properties) and imports name the `.ts` file; `erasableSyntaxOnly` in `tsconfig.json` checks the first.

## Packages

| Package | Owns |
| --- | --- |
| `cli` | The `napex` command, its human and `--json` output, and the parallel test runner |
| `preview` | The component preview ([Preview design](../explanation/design/preview.md)): the server for this machine, the LWC compiler and base components, the side panel, the browser stand-ins for `lightning/*` and `@salesforce/*`, the log and hot reload. It calls Apex through a `LiveOrg` in a worker thread (`workerorg.ts`), stopped through a shared flag the interpreter reads on loops and calls (`runtime/src/interpreter/stop.ts`) |
| `parser` | Turns Apex source into Napex's own AST, through `@apexdevtools/apex-parser`. Holds the parse cache |
| `types` | The type checker. Resolves names and types and reports compile errors |
| `runtime` | The interpreter: values, frames, statements, expressions, exceptions, the native class registry |
| `plugin-api` | The public contract for plugins: values, errors, SObject describes, queries, Ids |
| `stdlib` | The standard library as plugins: `System`, collections, `Database`, SOQL, `JSON`, `Schema`, `Http`, `Crypto`, dates, triggers, async and more |
| `formula` | A vendored formula engine (MIT) that computes formula fields |
| `mirror` | The schema format, the standard schema that ships with Napex, and the reader that turns source files into schema ([Project design](../explanation/design/project.md)) |
| `org-reader` | Maintainer tooling, not used by the CLI: reads an org's describes into the schema format, to build the standard schema and the conformance org data |
| `managed` | Reads managed package signatures and turns them into stubs and fake templates |
| `sf` | Runs the Salesforce CLI, for the few commands that read an org, and reads why it failed |
| `project` | Opens the sfdx project: sources, the project schema (standard schema plus source), `.napexrc` flags, setup records, packages, caches, reachability |
| `conformance` | Runs conformance cases locally and records them in scratch orgs. Holds the cases |
| `docs` | Builds the index of Salesforce's guides in the user cache and looks names up in it ([Principles design](../explanation/design/principles.md)) |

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

Several agents edit the repository in parallel, so changes land in the smallest module that owns them. That keeps merge conflicts rare. [CLAUDE.md](../../CLAUDE.md) lists the rules.

## The live org

A component preview keeps one org alive across a component's calls ([Preview design](../explanation/design/preview.md)). `openLiveOrg` (`project/src/live.ts`, contract in `live-org.ts`) runs each call and each queued job as a transaction (`runtime/src/interpreter/transaction.ts`): the carried run states of the last one that succeeded are copied in, as a test method gets `@TestSetup`'s, and are kept only if it succeeds, which is the rollback; the Id counters are the live org's own, so no rollback rewinds them. A cached value is rebound to the transaction that reads it (`stdlib/src/cache-carry.ts`, `runtime/src/interpreter/adopt.ts`). What crosses to the component is in `stdlib`: values (`aura-values.ts`) and errors (`aura-errors.ts`). A job that fails rolls back, and a transaction of its own then marks its `AsyncApexJob` row Failed. A reload opens the project again and lays what transactions changed over the new seed (`stdlib/src/record-carry.ts`).

## The preview's interface

The pages around a previewed component are a React app with [shadcn](https://ui.shadcn.com) components in `packages/preview/ui` ([docs/explanation/design/preview.md](../explanation/design/preview.md)). The frame the component runs in is plain JavaScript in `packages/preview/src/client`.

- `napex preview` builds the interface when it is missing or older than its source. After a change, start the preview again.
- `npm run test:browser` drives it in Chromium (`npx playwright install chromium` once). CI runs it on `main`, after the merge.
- Take a control from shadcn before writing one, and a colour from the tokens in `packages/preview/ui/ui.css`.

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

The decisions that hold are in [docs/explanation/design](../explanation/design/index.md).
