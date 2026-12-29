# Recipes

The steps and files for the changes made most often. Each recipe names every file the change touches, so work starts here and a search is only for what a recipe leaves open.

## Every change

1. **Worktree ready.** In a new worktree run `npm ci --ignore-scripts --prefer-offline && npx husky`. It takes about a second, links `@napex/*` to this worktree's own packages and sets up its git hooks, which no other command does: without them a commit and a push run no checks and say nothing. A symlink to the main checkout's `node_modules` points them at the main checkout's copy instead. Done when `npm run typecheck` passes.
2. **Find what to record.** New behaviour has a recording, or it stops with a [Gap](#gaps) (docs/explanation/design/principles.md). `npm run -s napex -- docs <Class.member | topic>` prints what Salesforce's guides say, which tells what to probe and is not evidence. When the inputs can be listed, find the rule with [a hunt](#a-hunt). If it says the index is not built, run `npm run -s napex -- docs build` once per machine. Done when you have a list of the values, errors, nulls and orders the change depends on.
3. **Record** every one of them. Write the change's cases (see [Cases](#cases)) and record them all in one run, since every run first connects through `sf` and deploys the classes the org does not hold yet. A run takes a free org of the pool, and waits when every one is taken. Every pool org has a managed package, Async Lib (`btcdev`), so what code sees of a package's names from outside its namespace can be recorded in any of them. A variant's case names its org with `--target-org`:
   `npm run -s napex -- conformance record <filter> <filter>...`
   A filter is a substring of the case path. Done when every case has its `*.expected.json`, and what cannot be recorded raises a Gap. The recording is the spec, error text included, and wins over the docs. When the org's behaviour looks wrong, it is still the behaviour to match.
4. **Red.** `npm run -s napex -- conformance check <filter> --verbose` fails or reports `not implemented`. Go by its list, and open a case and its recording when you build it: printed all at once, they fill the context.
5. **Build** by the recipe for the change, below.
6. **Green.** Run what covers the change: `npm run -s napex -- conformance check <filter>` and `npx vitest run <path>`. A filtered run starts at once; a full conformance check, full test run, `npm run suites` or `npm run yardstick` waits while another one runs on this machine, in any worktree. Then commit, push and open the pull request: it runs every check, as "Checks" in `CLAUDE.md` says. After a failed check, rerun only what failed here, and push again. Done when "CI passed" is green. A case that now passes comes off `packages/conformance/known-gaps.json`, which holds how each other case does not match: `check:conformance` fails on a change either way.

## Cases

Cases live in `packages/conformance/cases/<area>/`. Create one with the next free number: `npm run -s napex -- conformance new <area> <slug>` writes `cases/<area>/NNN-<slug>.apex` with a header line and prints its path (`tests` and `coverage`: a `Tst_<Slug>.cls` stub). Parallel branches pick the same number; that clash is resolved at merge time: the guard (`packages/conformance/src/numbering.test.ts`, part of `npm test` and so of the pre-commit hook) fails on two cases of an area with one number prefix, on a `known-gaps.json` entry with no case file, and on a `case area/NNN` citation of a case that does not exist, and its message names both files. Give the later case the area's next free number (`git mv` the `.apex` and its `.expected.json`) and repoint what cites it.

Each kind is an adapter listed in `packages/conformance/src/kinds.ts`: how its cases are found, stubbed, run here, recorded, written and compared. `record` is one run over them, `packages/conformance/src/record/recording-run.ts`.

| Kind | Files | Runs as |
| --- | --- | --- |
| Script | `NNN-name.apex` | Anonymous Apex |
| Script with classes | `NNN-name.apex` and `classes/*.cls`, `classes/*.trigger` in the area | Anonymous Apex, after the recorder deploys the classes |
| Several transactions | `NNN-name.apex` with `// next transaction` lines | The scripts between the lines, one after another, each committed; an uncaught exception is a debug line of level EXCEPTION and the next one still runs. The async jobs a script queued run after it. `// next transaction after 8 seconds` waits first: the recorder in real time, Napex by moving its clock |
| Compile | `NNN-name.compile.cls` in `cases/compile/`: classes and triggers between `// next class` lines, a class at another version after its own `// apiVersion: 66.0` line | A check-only deploy, shared by the compile cases of a run; every problem of each class with its line, or none. Put many mistakes in one class, one a method. A syntax error or a missing interface method can hide the others, so it gets a class of its own. Start each class name with `Sb_`: a case with another name may hide a platform type and is deployed alone |
| Test class | `cases/tests/Tst_Name.cls` | An Apex test run, outcome per method |
| UI API | `NNN-name.uiapi.json` in `cases/uiapi/` | A request to the org's UI API; the status and body go to `NNN-name.expected.json` ([UI API cases](#ui-api-cases)) |
| Coverage | `cases/coverage/Tst_Name.cls` with a `// coverage` line at the top, the code under test in `classes/` | A test run; the lines the org counted and covered go to `Tst_Name.coverage.json` |

A case shows each value it depends on with `System.debug`, one value per line, and covers the edges: null, empty, the error message. A case for an org variant or a switched setting starts with a `// variant:` or `// switch:` line (`packages/conformance/org/README.md`).

## UI API cases

`npm run -s napex -- conformance new uiapi <slug>` writes the stub; `record` and `check` take it like any case, and one `record` run records them all over one connection.

```json
{
  "about": "what the case shows",
  "variant": "person-accounts",
  "records": {
    "account": { "apiName": "Account", "fields": { "Name": "Sb" } },
    "contact": { "apiName": "Contact", "fields": { "LastName": "Sb", "AccountId": "@account" } }
  },
  "user": { "profile": "Standard Platform User", "permissionSets": ["Sb_Sharing"] },
  "request": { "adapter": "lightning/uiRecordApi.getRecord", "args": { "recordId": "@contact", "fields": ["Contact.Name"] } }
}
```

- `request` is what a component's adapter is configured with (the preview's `UiCall`). The org is asked through the REST resource in `packages/conformance/src/uiapi/uiapi-route.ts`; an adapter or argument it lacks is added there.
- `records` are made in this order, in the org by REST and in the preview by `createRecord`, and deleted after the run. `@<name>` stands for a record's Id, `@runningUser` and `@caseUser` for a user's. Leave out `variant` and `records` when not needed.
- `user` asks as a user of that profile and those permission sets; without it the recording user asks. The recorder makes the org user once and keeps it. A scratch org has one free `Salesforce` licence and three `Salesforce Platform` licences, so reuse a choice.
- Ids, the two users' names, the etags and the times the save itself sets are masked. Everything else, the status included, is compared.
- A case that does not match goes in `known-gaps.json` with an issue: `"<area>/<file>": "fail"`, `"not-implemented: <feature>"` or `"crashed"`.

A record field written `"@recordType:Sb_RtPick__c.Sb_RtFirst"` (object and record type name) is replaced by that record type's Id, in the org and in the preview.

## Browser probe

What only a browser shows (wires after a write, events and methods of base components, record forms, what a component is handed, i18n values) is recorded by one component, `packages/conformance/org/main/default/lwc/sbProbe`, with `classes/Sb_Probe*.cls`; `lwc/sbProbeI18n` prints the `@salesforce/i18n` values alone.

1. Add the behaviour to the probe: put what it sees in `this.log.<section>`, masked of ids and of anything that changes per run. A step that needs a person (typing, clicking) goes in `packages/conformance/src/record/probe-drive.ts`. Where it waits for what it set off to end, it is `await this.settle()`, never a timer of its own: the driver ends it, after 4 seconds in the org and when the page is quiet in the preview.
2. Record: `node --experimental-transform-types packages/conformance/src/record/probe-record.ts <pool alias>`. It deploys the probe, takes the org's lock, sets the user's locale for each run and leaves the user at rest, and writes `cases/browser/probe.expected.json` (en_US) and `i18n.expected.json` (each locale of its list). The login URL holds a session: it is never printed or saved.
3. Compare with the preview: `npm run test:browser -- probe.spec`, and `packages/lightning/preview/src/modules/locale.test.ts` for the i18n values. A locale not in `packages/lightning/preview/src/modules/locale.ts` `ORG_LOCALES` is a Gap: record it, then add its row.

## The scratch org

- Aliases: the default variant is the pool of `packages/conformance/org/pool.json`; `sandbar-conformance-person` (person-accounts) and `sandbar-conformance-acr` (multi-account-contacts) are variants. How to build, check and replace an org: `packages/conformance/org/README.md`.
- The recorder deploys only a case's `classes/` folder. A new object, field, flow, validation rule or duplicate rule goes in `packages/conformance/org/main/default/`. Then:
  1. grant each new field in `permissionsets/Sb_Conformance.permissionset-meta.xml`;
  2. deploy only the new paths to every org of the pool: `cd packages/conformance/org && sf project deploy start -o <alias> -d <path> -d <path>`. Other recordings share the orgs, so deploys add and never replace;
  3. add a `delete` line for a new object to `org/clean.apex` and one bullet to `org/README.md`.
- To learn whether the org accepts some metadata, run the same deploy with `--dry-run`.

## Gaps

What no recording pins down raises a **Gap**, whatever the docs say: `throw new NotImplementedError('<feature>', ctx.loc)`, with the feature named as a user would search for it. A path without a recording always raises its Gap, even where a default value looks right. Variants of the same thing:

- Flow construct: `flowGap(fr, element, feature)`, or `gapElement(name, feature)` for an element (`packages/flow/src/running/gap.ts`). It is raised when an interview reaches the construct, never when the flow compiles.
- Org setting: `settingOf(at.host, settings, setting)` (`packages/org/src/saving/order-of-execution/save-plan.ts`).

## A native class or method

A native class is an Apex class written in TypeScript: `System`, `Database`, `Schema`, `String`... The model to copy is `packages/apex/classes/src/system/featuremanagement.ts`, about 50 lines.

1. Find the file that owns the class: `grep -rn "defineClass('<Name>'" packages/apex/classes/src packages/apex/values/src`. Add the method to its `r.defineClass(...)`.
2. A new class gets a file in the part it belongs to (`scripts/import-order.json`). It exports `defineNativeClasses({ name: 'apex-classes/<area>', register(r) { r.defineClass('Name', { namespace: 'System', statics, instance, constructors }) } })`. The method only adapts: what the org does goes in the part that owns it.
3. A new file takes one line in its part's class list: `packages/apex/classes/src/native-classes.ts`, or `packages/apex/values/src/value-classes.ts` for a class that asks nothing of the org. `builtInClasses` (`packages/apex/classes/src/index.ts`) is whatever those two files export.
4. A signature is `params: ['String'], returns: 'Boolean', impl: (ctx, args) => ...`, and an array of them makes overloads. The type checker reads signatures from the registry, so a native class needs no checker change. The generated `packages/apex/classes/src/system/documented-methods.ts` (`scripts/build-method-names.ts`) lists what Apex documents on `List`, `Set`, `Map`, `SObject` and `String` only, and a new method leaves it as it is. With no org to record in, the method declares its signature and throws its [Gap](#gaps). Its case waits for the recording: `check:conformance` fails on an unrecorded case, so put the case's script in an issue and leave it out of the commit.
5. A class whose objects hold text or other values gives their size in `heapSize`, next to `instance`; without it an object counts 24 bytes (docs/agents/adr/0252-approximated-heap.md).

Building blocks: values come from `@napex/apex-model` (`string`, `boolean`, `integer`, `decimal`); the org's rows come from `rowsNamed(orgRun(ctx), 'Object')`, and what the org holds during a run is on `OrgRun` (`packages/org/src/records/run/run-state.ts`; a new kind of state is a field there and an entry in `org-run.ts`); everything a method can ask the runtime is on `NativeContext` (`packages/apex/model/src/contract.ts`). A test of what Apex sees is a conformance case. A unit test of what conformance cannot reach calls the part with fakes: copy `packages/org/src/saving/save.test.ts` (`fakeHost`), or take a method's context from `nativeContext` (`@napex/apex-model/org-kit`). A test that needs a whole runtime sits in `packages/project`.

## What the platform does on a save

Fills, refusals and records the platform creates belong to a save plan of an object family, in the platform layer (docs/explanation/design/saves.md). The model to copy is `packages/org/src/saving/objects/content-version.ts`.

1. Find the object's family among the files of `packages/org/src/saving/objects/`. A new family is a new file there plus one line in the `PLATFORM` list in `objects/index.ts`.
2. A plan is the standard plan plus differences: `STANDARD.before('<phase>', fn, { touches: [...] }).after(...).pinnedBy(PROBE)`. The phases are `standardPlan` in `phases/names.ts`: `systemValidation`, `copies`, `beforeSaveFlows`, `beforeTriggers`, `customValidation`, `deleteRestrictions`, `duplicateRules`, `write`, `afterTriggers`, ..., `afterSaveFlows`, `parentSave`, `commit`.
3. Records the plan makes go in `created: [{ object, by, plans }]`.
4. Add a row to the behaviour table at the top of the family's file.
5. A behaviour that every object has belongs to its phase module in `packages/org/src/saving/phases/`, not to a family: a rule of one object goes in `saving/objects/`, a general check in `saving/checks/`. The folder `checks/` spans phases: each file is called by the phase that needs it (`systemValidation` for the values given, `customValidation` and `duplicateRules` for the record after the before triggers).

A refusal is `failRow` with the status code, text and fields the recording shows, in the phase where the recording puts it among the triggers (no recording: a [Gap](#gaps)):

```ts
const refuseName: Phase = (at) => {
  for (const row of liveRows(at)) if (text(sobject(row.incoming!).fields, 'Name') === 'x') failRow(at, row, [{ code: '<STATUS_CODE>', message: '<recorded text>', fields: ['Name'] }]);
};
// STANDARD.before('write', refuseName, { touches: [] })
```

For a unit test, copy `packages/org/src/saving/email/platform-email.test.ts`: it runs phases on a bare attempt.

## A flow element or operator

1. An element is a file in `packages/flow/src/elements/` (record elements in `elements/records/`) and a line in `elements/index.ts` that names it for its tag, with its entry in `elements/elements.test.ts`. What it needs from the program around it is in `running/host.ts`. Operators and the join of conditions live in `resources/conditions.ts`; Decisions and `running/entry.ts` (entry conditions) build on them.
2. A flow compiles once into closures (docs/explanation/design/language.md). Run state arrives through the `Frame`, never through captured variables.
3. The case's flow goes in `packages/conformance/org/main/default/flows/Sb_<Name>.flow-meta.xml`, active. Put it on its own object, or gate it on a field value, so that other cases never start it. Deploy it, then record.

## A language feature

Syntax, types and statements go through the parser, the checker and the runtime. The `switch` over statements and expressions of each (`map.ts`, `checker.ts`, `compile.ts`) calls the code for the concern:

1. the AST node in `packages/apex/parser/src/ast.ts`, mapped by a `mapX` function in `packages/apex/parser/src/map/`;
2. its type rules in `packages/apex/type-checker/src/`. A compile error's text matches the recording's `compileProblem` exactly;
3. running it in `packages/apex/interpreter/src/`, compiling in `compile/`;
4. its coverage (docs/explanation/design/coverage.md): which of its lines count, as a `case` in `coverage/coverage-lines.ts` (the switches there are exhaustive), and a probe (`coverage/probes.ts`) where the compiled form runs each of them. `packages/apex/interpreter/src/coverage/coverage-probes.test.ts` fails on a line that counts and has no probe; add the syntax to a class of `cases/coverage/`, which also records what the org counts.

## A hunt

A hunt finds every difference of one area at once. The model to copy is the newest `scripts/hunt-*.ts`.

1. **Map the area.** List what can be asked: every value of each input, and which inputs meet. Take the list from the org where it has one (its completions list every platform method, its describe every object and field). Docs, Java and the libraries the org is built on suggest questions; the org alone answers them. Done when the map is a list a script can walk, and what it leaves out is written down.
2. **Generate two sets of questions**, with other types, objects or values in the second. Mix right, nearly right and wrong ones. Keep the second set closed until step 5.
3. **Ask the org about the first set.** Compile questions go in one check-only deploy, one a method, 200 a class; [Cases](#cases) says which mistakes hide others and need a class of their own. Runtime questions go through `hunt` of `scripts/runtime-hunt.ts`, one line of Apex each: it drops those the org does not compile, catches each exception, and goes on after an error that ends the script. A question that saves takes `rollback`.
4. **Fix the rules.** Sort the differences: Napex refuses what the org accepts, Napex accepts what the org refuses, another text. Start with the first kind. Write the rule behind the largest group, measure again against the stored answers, and repeat. Done when each remaining difference has a named cause.
5. **Open the second set** and report its score from before any fix it leads to. New kinds of difference mean the rule was too narrow: back to step 4.
6. **Keep a thin case** of accepted and refused questions, and run [The suites](#the-suites): real code finds the valid calls a generator misses.
7. **Report** both sets before and after in the pull request, with what is left. Each cause left over becomes an issue. Done when no valid code is refused in either set and no suite lost a test.

## The suites

Napex's yardsticks (docs/explanation/design/principles.md). "Checks" in `CLAUDE.md` says when to run them. Run them when the code is done, with `S` set to the Napex checkout under test (a worktree) and `P` to the `private/` folder of the main checkout (it is ignored, so a worktree has none):

- Nebula Logger: `cd <NebulaLogger clone> && NAPEX_NO_RC=1 $S/bin/napex test --all --json`
- SOQL Lib: `cd $P/vendor/btcdev/soql-lib && NAPEX_NO_RC=1 $S/bin/napex test --all --json`
- DML Lib: `cd $P/vendor/btcdev/dml-lib-4.0.0 && NAPEX_NO_RC=1 $S/bin/napex test --all --json`

`npm run suites -- --fetch` clones the public projects of `scripts/suites.json` into `~/.cache/napex/suites` (another folder: `--folder <path>`), each at its pinned commit with the packages it builds on, runs them all and says how many tests each milestone has left. Name suites to run only those: `npm run suites -- kerndx`. Leave the code as it is until a run ends: one that saw it change is refused. It fails when a test that passed in `scripts/suites-baseline.json` no longer does; when more pass, `--update` writes the new baseline, which goes into the same pull request. A test that an org fails too goes under `failsInOrg` of its suite, with the path of the recording in `packages/conformance/cases` that shows it, and is not counted.

`npm run yardstick -- --against <checkout>` loads the suites marked `timed` in `scripts/suites.json` and runs this checkout and another one in turn and says what differs: each project's passes before and after, what is lost and what is gained (conformance cases and test methods, named one by one), and whether a warm run, a cold run or a one-line script is slower. Only a lost result (a method or case that passed, a class that ran) or a time over its limit fails it. `--against` is a second checkout with its own `node_modules`, such as the tip of the branch you merge into, or a commit unpacked with `git archive <commit> | tar -x -C <folder>`. A time difference is sure when every round falls on the same side. Run it on an otherwise idle machine.

`jq '.summary.methods, .summary.gaps'` shows the counts and the Gaps ranked by methods. A behaviour question no recording settles is not handed to the user: record it, or raise a Gap (docs/explanation/design/principles.md).

## Closing a project's Gaps

Work in batches; fixing one Gap and running again shows only the next one.

1. **Scan.** `napex gaps --all --json` in the project folder lists the missing members, ranked (docs/explanation/design/language.md). Take those with `direct` above 0 first; leave those with `reached` 0. Split the list by the file that owns each class, so parallel agents do not share a file.
2. **Record the batch in one run**, then build it by [A native class or method](#a-native-class-or-method).
3. **Census.** `napex test --all --census --json` lists the Gaps that depend on a value, all at once. Batch those the same way.
4. Repeat from 3 while the census finds new Gaps.

## An issue from a real project's run

1. Reproduce it first: `napex test <Class.method> --verbose` in the project folder.
2. Names from a private org stay in `private/` (docs/explanation/design/principles.md). Cases use made-up `Sb_` objects that show the same behaviour.
3. Put the before and after counts of `napex test --all` in the PR body.
