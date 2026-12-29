# Napex

Napex runs Apex tests and previews Lightning web components on your own machine, with no org and no deploy. The goal: a project's tests pass and fail here exactly as they do in a real org, in seconds. Public test suites going green are the roadmap.

It is pre-alpha: make a breaking change when it gives a better design.

## Recording or Gap

A pass that rests on a guess is worse than a stop. So each platform behaviour (a value, an error text, a null, an order) either matches a recording from a real scratch org or stops with a **Gap**, `NotImplementedError`. Salesforce's docs and your memory tell you what to record; only the recording is evidence. Change the code to match a recording, never the reverse.

## Hunt for the rule

One wrong example shows that a rule is wrong, not what the rule is. So when a rule's inputs can be listed (types, arguments, operators, clauses, states), **hunt**: ask the org every combination at once and compare its answers with Napex's. The skill `hunt` has the steps for compile rules; runtime questions go in script cases ("Cases" in `docs/agents/recipes.md`).

- **Fix the rule, not the case.** The fix explains every answer of its kind, not only the reported one.
- **Prove it on held-out questions**: a second set, first opened when the rule is written.
- **Valid code always compiles.** Refusing code the org accepts is the worst difference, because an agent then "fixes" code that was right. A hunt merges with none.
- **Say what is left**: how many questions were asked, how many still differ, and why.

The compiler aims to be right about all code that can be written; the runtime about what projects use, with a Gap for the rest.

## Where code goes

Folders are named for what an org does, so find the behaviour and you have found the folder. From the top layer down:

```text
packages/
  cli/              the napex command: flags in, text or JSON out
  conformance/      cases recorded in scratch orgs, and the recorder
  lightning/
    preview/        live preview of a component: server, compiler, ui
    data/           the UI API: record types, picklists, layouts
  project/          opens an sfdx project, connects the ports, runs the tests
  real-org/         reads a real org through the sf CLI
  apex/             the language
    interpreter/    runs Apex, compiled to closures
    classes/        native classes: System, Database, Schema...
    type-checker/   types, names and compile errors
    parser/         source to AST
    values/         strings, dates, numbers, collections
    model/          what every apex part shares
  flow/             compiles flows and runs their interviews
  org/src/          the simulated org, which knows no Apex runtime
    jobs/  saving/  querying/  access/  formulas/  records/
  schema/           the standard schema, and source files read into schema
  formula/          vendored formula engine
```

- A **part** is a folder or package with one entry, its `index.ts`. Import a part only through its entry.
- Imports go down the order in `scripts/import-order.json`. A lower part that needs a higher one declares a **port**, and `project` connects it.
- A native class is an adapter: it reads arguments, calls a part and shapes the result. The org's rules live in the part.
- A test sits with its part, calls the entry and fakes the ports.
- Names, types and test cases carry the explanation: code has no comments.

## What to read

The ticket and this file are enough to start. Open the rest when its case comes up:

- **Building a change:** `docs/agents/recipes.md`, only "Every change" and the one section for your change (`grep -n '^## '` lists them). It names the files to touch, so read it before searching the code.
- **Changing an existing function:** `grep -rn "<function or file>" docs/explanation/design`, then the section that matches.
- **Why code looks odd:** the same grep in `docs/agents/adr`. Record a new oddity under "In the code" of the record it belongs to.
- **An unfamiliar project word:** grep it in `docs/agents/glossary.md`.
- **The map above is not enough:** `docs/agents/architecture.md` says what each package owns.
- **Creating or linking issues:** they live in napex-dev/napex, through `gh`. One issue is one fix, with a type, an area and a state label; there are no parent issues and no sub-issues, and only a `Spec:` issue holds several fixes. The rules and commands are in `docs/agents/issue-tracker.md`, labels in `docs/agents/triage-labels.md`.

These fill the context when opened or listed whole. Query them instead:

- `packages/conformance/cases/` (23 MB): open the one case and recording you are building.
- `packages/conformance/org-data/`, `packages/schema/standard/` (gzipped: `gunzip -c <file> | jq`) and `scripts/suites-baseline.json`: use `jq` for the one entry.
- `packages/conformance/known-gaps.json` and `packages/conformance/org/README.md`: grep for your case or object.
- `website/`, `packages/formula/` (vendored) and `package-lock.json`: only when the ticket is about them.

## Checks

Run what covers the change:

- `npx vitest run <path>`
- `npm run -s napex -- conformance check <filter>`
- `npm run typecheck`

A commit runs `node scripts/run-checks.mjs`. The pull request runs `npm test` and `npm run check:conformance` on GitHub, and its check "CI passed" is the gate before the merge: do not run either in full on this machine. Push when the work is done, follow it with `gh pr checks --watch`, and fix what it finds. A subagent stops at its commit; the main agent pushes.

`npm run suites` runs once for each pull request that changes what Apex or the org does. `npm run yardstick` is for performance work, run once by the main agent.

Baselines and known gaps only shrink, except for a case recorded ahead of its build.

## Pull requests

Always open a pull request with the `/mattpocock-skills:pr` skill: it holds the template for the body.
