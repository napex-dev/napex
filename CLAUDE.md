# Napex

## Pre Alpha
This package is in pre-alpha and therefore you are allowed and even encouraged to make breaking changes when they improve the functionality and architecture of the app

## Where code goes

Recipes for a native class or method, a save behaviour, a flow element, a language feature, a conformance case or a scratch-org recording: `docs/agents/recipes.md`. Read it before searching the code; it names the files and commands for each.

Several agents edit this repo in parallel, so each change lands in the smallest file that owns its concern.

`Interpreter` (`runtime/src/interpreter.ts`), `Checker` (`types/src/checker.ts`) and `Mapper` (`parser/src/map.ts`) are **core classes**: state, public entry points, and the statement/expression dispatch switch. A core class gains only a field, an entry point, or a dispatch `case` that calls into a module.

All other logic is a free function in the sibling folder (`interpreter/`, `checker/`, `map/`) that takes the instance first: `binaryOp(rt, e, frame)`. The first parameter is `rt` (Interpreter), `ck` (Checker) or `mp` (Mapper); Mapper functions are named `mapX`. Each module's first line states the concern it owns: read those lines (`head -1 packages/runtime/src/interpreter/*.ts`) to pick the module. Shared types and helpers (`Frame`, `Scope`, `Place`) are exported from the core file.

The interpreter compiles Apex to closures that every test run shares (docs/explanation/design/language.md): a function in `interpreter/compile-*.ts` takes `b` (Build), works out what the source settles, and returns a closure that gets the run as its arguments. A closure or a cache never holds a value of a run.

- Split a module once it passes about 400 lines or mixes two concerns, and give the new module its own first-line concern.
- Write lists that every feature appends to (plugin lists, registries, exports) one entry per line.
- Give functions names distinct from the locals at their call sites: `placeOf`, `buildQuery`, `targetOf`.
- Finish with `npm run typecheck`, `npm test` and `npm run check:conformance` all green. A case that fails the recording and is not in `packages/conformance/known-gaps.json` is a regression; remove a case from that list when its feature lands.

Native library code (Apex's `String`, `Schema`, `Database`...) lives in `packages/stdlib/src/`, one plugin per file. The first line of each file states its concern: `head -1 packages/stdlib/src/*.ts`. A plugin is listed in `packages/stdlib/src/index.ts` in the export block and in the `stdlib` array.


## Agent skills

### Issue tracker

Issues live in GitHub Issues on napex-dev/napex, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

Tickets split from a parent issue (a spec or a map) are native GitHub sub-issues of it (`POST repos/napex-dev/napex/issues/<parent>/sub_issues` with the child's database id), and their blockers are native issue dependencies.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `docs/agents/glossary.md` + `docs/explanation/design/`. See `docs/agents/domain.md`.
