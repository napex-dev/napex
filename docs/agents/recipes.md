# Recipes

The steps and files for the changes made most often. Each recipe names every file the change touches, so work starts here and a search is only for what a recipe leaves open.

## Every change

1. **Worktree ready.** In a new worktree run `npm ci --ignore-scripts --prefer-offline`. It takes about a second and links `@napex/*` to this worktree's own packages. A symlink to the main checkout's `node_modules` points them at the main checkout's copy instead. Done when `npm run typecheck` passes.
2. **Read the docs.** `npm run -s napex -- docs <Class.member | topic>` prints what Salesforce's guides say, with the page, and `not documented` where they are silent on exceptions or null (docs/explanation/design/principles.md). If it says the index is not built, run `npm run -s napex -- docs build` once per machine. Done when you have a list of what the docs state and what they leave open.
3. **Record** what they leave open. Write the change's cases (see [Cases](#cases)) and record them all in one run, since every run first connects through `sf` and deploys the classes the org does not hold yet:
   `npm run -s napex -- conformance record --target-org sandbar-conformance-sb <filter> <filter>...`
   A filter is a substring of the case path. Done when every case has its `*.expected.json`, or a [documented outcome](#a-documented-outcome). The recording is the spec, error text included, and wins over the docs. When the org's behaviour looks wrong, it is still the behaviour to match.
4. **Red.** `npm run -s napex -- conformance check <filter> --verbose` fails or reports `not implemented`.
5. **Build** by the recipe for the change, below.
6. **Green.** Use the filtered check while building, because the full check takes about 10 s. Finish with `npm run typecheck`, `npm test` and `npm run check:conformance`, all passing. A case that now passes comes off `packages/conformance/known-gaps.json`.

## Cases

Cases live in `packages/conformance/cases/<area>/`. Create one with the next free number: `npm run -s napex -- conformance new <area> <slug>` writes `cases/<area>/NNN-<slug>.apex` with a header line and prints its path. Parallel branches pick the same number; that clash is resolved at merge time: the guard (`packages/conformance/test/numbering.test.ts`, part of `npm test` and so of the pre-commit hook) fails on two cases of an area with one number prefix, on a `known-gaps.json` entry with no case file, and on a `case area/NNN` comment that cites a case that does not exist, and its message names both files. Give the later case the area's next free number (`git mv` the `.apex` and its `.expected.json`) and repoint the comments that cite it.

| Kind | Files | Runs as |
| --- | --- | --- |
| Script | `NNN-name.apex` | Anonymous Apex |
| Script with classes | `NNN-name.apex` and `classes/*.cls`, `classes/*.trigger` in the area | Anonymous Apex, after the recorder deploys the classes |
| Test class | `cases/tests/Tst_Name.cls` | An Apex test run, outcome per method |
| Coverage | `cases/coverage/Tst_Name.cls` with a `// coverage` line at the top, the code under test in `classes/` | A test run; the lines the org counted and covered go to `Tst_Name.coverage.json` |

A case shows each value it depends on with `System.debug`, one value per line, and covers the edges: null, empty, the error message. A case for an org variant or a switched setting starts with a `// variant:` or `// switch:` line (`packages/conformance/org/README.md`).

### A documented outcome

A script case whose every line the docs settle needs no org. Write `NNN-name.documented.json` beside it: a recording's fields plus `"source": { "guide", "version", "page", "quote" }`, copied from what `napex docs` prints. A case that shows an error message, an exception type, null or an order the docs do not state is recorded instead. Recording a case deletes its documented outcome.

## The scratch org

- Aliases: `sandbar-conformance-sb` (default variant), `sandbar-conformance-person` (person-accounts), `sandbar-conformance-acr` (multi-account-contacts), and `sandbar-conformance-old` for email cases once `-sb` has used its 15 single emails for the day.
- The recorder deploys only a case's `classes/` folder. A new object, field, flow, validation rule or duplicate rule goes in `packages/conformance/org/main/default/`. Then:
  1. grant each new field in `permissionsets/Sb_Conformance.permissionset-meta.xml`;
  2. deploy only the new paths: `cd packages/conformance/org && sf project deploy start -o sandbar-conformance-sb -d <path> -d <path>`. Other recordings share the org, so deploys add and never replace;
  3. add a `delete` line for a new object to `org/clean.apex` and one bullet to `org/README.md`.
- To learn whether the org accepts some metadata, run the same deploy with `--dry-run`.

## Gaps

What neither a recording nor the docs pin down raises a **Gap**: `throw new NotImplementedError('<feature>', ctx.loc)`, with the feature named as a user would search for it. A path with neither always raises its Gap, even where a default value looks right. Variants of the same thing:

- Flow construct: `flowGap(fr, element, feature)`, or `gapElement(name, feature)` for an element (`packages/flow/src/flow-runner/gap.ts`). It is raised when an interview reaches the construct, never when the flow compiles.
- Org setting: `settingOf(ctx, settings, setting)` (`packages/stdlib/src/order-of-execution/save-plan.ts`).

## A native class or method

A native class is an Apex class written in TypeScript: `System`, `Database`, `Schema`, `String`... The model to copy is `packages/stdlib/src/featuremanagement.ts`, about 50 lines.

1. Find the plugin that owns the area: `head -1 packages/stdlib/src/*.ts`. Add the method to its `r.defineClass(...)`.
2. A new area gets a new file, `packages/stdlib/src/<area>.ts`. Its first line states the concern and names its cases. It exports `definePlugin({ name: 'stdlib/<area>', register(r) { r.defineClass('Name', { namespace: 'System', statics, instance, constructors }) } })`.
3. A new plugin takes 3 lines in `packages/stdlib/src/index.ts`: the import, the `export {` block, and the `stdlib` array. `packages/runtime/test/stdlib-plugins.test.ts` checks that the lists agree.
4. A signature is `params: ['String'], returns: 'Boolean', impl: (ctx, args) => ...`, and an array of them makes overloads. The type checker reads signatures from the registry, so a native class needs no checker change.

Building blocks: values come from `@napex/plugin-api` (`string`, `boolean`, `integer`, `decimal`); the org's rows come from `rowsNamed(ctx, 'Object')` (`packages/stdlib/src/org-store.ts`); everything a method can ask the runtime is on `NativeContext` (`packages/plugin-api/src/index.ts`). For a unit test that conformance cannot reach, copy `packages/runtime/test/email.test.ts`: `orgRuntime({ objects, ... })` (`packages/runtime/test/org-runtime.ts`), then `runTests`. A test without a runtime takes its context from `nativeContext` (`packages/plugin-api/test/org-kit.ts`).

## What the platform does on a save

Fills, refusals and records the platform creates belong to a save plan of an object family, in the platform layer (docs/explanation/design/saves.md). The model to copy is `packages/stdlib/src/platform/content-version.ts`.

1. Find the family: `head -1 packages/stdlib/src/platform/*.ts`. A new family is a new file there plus one line in the `PLATFORM` list in `platform/index.ts`.
2. A plan is the standard plan plus differences: `STANDARD.before('<phase>', fn, { touches: [...] }).after(...).pinnedBy(PROBE)`. The phases are `standardPlan` in `order-of-execution/plan.ts`: `systemValidation`, `beforeSaveFlows`, `beforeTriggers`, `customValidation`, `duplicateRules`, `write`, `afterTriggers`, ..., `afterSaveFlows`, `parentSave`, `commit`.
3. Records the plan makes go in `created: [{ object, by, plans }]`.
4. Add a row to the behaviour table at the top of the family's file.
5. A behaviour that every object has belongs to its phase module in `packages/stdlib/src/order-of-execution/` (`head -1` to find it), not to a family.

For a unit test, copy `packages/stdlib/test/platform-email.test.ts`: it runs phases on a bare attempt.

## A flow element or operator

1. An element lives in its own module under `packages/flow/src/flow-runner/` (`head -1` to find it). A new element kind gets a `case` in `compileElement` in `packages/flow/src/flow-runner.ts` that calls its module. Operators live in `conditions.ts` (Decisions) and `entry.ts` (entry conditions).
2. A flow compiles once into closures (docs/explanation/design/language.md). Run state arrives through the `Frame`, never through captured variables.
3. The case's flow goes in `packages/conformance/org/main/default/flows/Sb_<Name>.flow-meta.xml`, active. Put it on its own object, or gate it on a field value, so that other cases never start it. Deploy it, then record.

## A language feature

Syntax, types and statements go through all three core classes, and each gains only a dispatch `case` (see "Where code goes" in `CLAUDE.md`):

1. the AST node in `packages/parser/src/ast.ts`, mapped by a `mapX` function in `packages/parser/src/map/`;
2. its type rules in `packages/types/src/checker/`. A compile error's text matches the recording's `compileProblem` exactly;
3. running it in `packages/runtime/src/interpreter/`;
4. its coverage (docs/explanation/design/coverage.md): which of its lines count, as a `case` in `interpreter/coverage-lines.ts` (the switches there are exhaustive), and a probe (`interpreter/probes.ts`) where the compiled form runs each of them. `packages/runtime/test/coverage-probes.test.ts` fails on a line that counts and has no probe; add the syntax to a class of `cases/coverage/`, which also records what the org counts.

## The suites

Napex's yardsticks (docs/explanation/design/principles.md). Each runs in seconds; run them all before and after a change that could move them, with `S` set to the Napex checkout under test (a worktree) and `P` to the `private/` folder of the main checkout (it is ignored, so a worktree has none):

- Nebula Logger: `cd <NebulaLogger clone> && NAPEX_NO_RC=1 $S/bin/napex test --all --json`
- SOQL Lib: `cd $P/vendor/btcdev/soql-lib && NAPEX_NO_RC=1 $S/bin/napex test --all --json`
- DML Lib: `cd $P/vendor/btcdev/dml-lib-4.0.0 && NAPEX_NO_RC=1 $S/bin/napex test --all --json`

`jq '.summary.methods, .summary.gaps'` shows the counts and the Gaps ranked by methods. A behaviour question no recording settles is decided by the order in docs/explanation/design/principles.md, not handed to the user.

## Closing a project's Gaps

Work in batches; fixing one Gap and running again shows only the next one.

1. **Scan.** `napex gaps --all --json` in the project folder lists the missing members, ranked (docs/explanation/design/language.md). Take those with `direct` above 0 first; leave those with `reached` 0. Split the list by the stdlib file that owns each class, so parallel agents do not share a file.
2. **Record the batch in one run**, then build it by [A native class or method](#a-native-class-or-method).
3. **Census.** `napex test --all --census --json` lists the Gaps that depend on a value, all at once. Batch those the same way.
4. Repeat from 3 while the census finds new Gaps.

## An issue from a real project's run

1. Reproduce it first: `napex test <Class.method> --verbose` in the project folder.
2. Names from a private org stay in `private/` (docs/explanation/design/principles.md). Cases use made-up `Sb_` objects that show the same behaviour.
3. Put the before and after counts of `napex test --all` in the PR body.
