# Napex

Napex runs Apex tests and previews Lightning web components on your own machine, with no org and no deploy. The goal: a project's tests pass and fail here exactly as they do in a real org, in seconds. Public test suites going green are the roadmap.

It is pre-alpha: make a breaking change when it gives a better design.

## Recording or Gap

A pass that rests on a guess is worse than a stop. So each platform behaviour (a value, an error text, a null, an order) either matches a recording from a real scratch org or stops with a **Gap**, `NotImplementedError`. Salesforce's docs and your memory tell you what to record; only the recording is evidence. Change the code to match a recording, never the reverse.

## Hunt for the rule

One wrong example shows that a rule is wrong, not what the rule is. So when a rule's inputs can be listed (types, arguments, operators, clauses, states), **hunt**: ask the org every combination at once and compare its answers with Napex's. The skill `hunt` has the steps for compile rules; how flows behave is asked by `npm run -s flow-hunt` (`docs/agents/recipes/flow.md`, "Ask in bulk"), and other runtime questions go in script cases (`docs/agents/recipes/cases.md`).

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

## Every change

A ticket that changes what Apex, a flow or the org does at runtime goes by the skill `ticket`, which replaces these steps. For any other change:

You are the main agent when no one handed you a worktree. A subagent works in the worktree it was given and stops at its commit: steps 2, 4 and 5 are the main agent's. Go through all five without asking.

1. **Claim the ticket**, if there is one, before reading code:

   ```sh
   gh issue edit <number> --add-assignee @me
   item=$(gh project item-add 1 --owner napex-dev --url https://github.com/napex-dev/napex/issues/<number> --format json --jq .id)
   gh project item-edit --id "$item" --project-id PVT_kwDOFjgnL84BxHXD --field-id PVTSSF_lADOFjgnL84BxHXDzhvA3rQ --single-select-option-id 47fc9ee4
   ```

   Done when the board shows it `In Progress`.
2. **Enter a worktree** of its own with `EnterWorktree`, also for a change of one line. In it run `npm ci --ignore-scripts --prefer-offline && npx husky`: without it, imports resolve to the main checkout and the git hooks run no checks and say nothing.
3. **Build** by `docs/agents/recipes.md`, and commit.
4. **Open the pull request** as soon as the work is done: push, and write the body with the `/mattpocock-skills:pr` skill. It closes the ticket with `Closes #<number>`.
5. **Follow it to green** with `gh pr checks --watch` as a background command. On a failure, `gh run view <run> --log-failed | tail -60`, fix it, and push again. Done when "CI passed" is green.

## Protect your context

The context is your working memory, and this repo can fill it with one command: 6,400 case files, recordings of up to 390 KB, and a full copy of the repo in each folder of `.claude/worktrees/`. **Peek** before you read: count first, then open the one part you need.

- **Search the source** with `git grep -n "<word>" -- packages ':!packages/conformance'`. It skips the other worktrees, and the cases, which are nine tenths of the matches.
- **Search the cases** by file name first: `git grep -l "<word>" -- packages/conformance/cases | head -20`. Then open the one case and recording you are building.
- **Long output goes to a file**: `<command> > <scratch file> 2>&1; tail -20 <scratch file>`, then grep the file. `conformance check --verbose` prints up to 900 KB, so give it one case.
- **JSON goes through `jq`** for the one entry: `packages/conformance/org-data/`, `scripts/suites-baseline.json`, and `packages/schema/standard/` (`gunzip -c <file> | jq`).
- **Grep these for your word**: `docs/agents/adr/`, `docs/agents/glossary.md`, `docs/explanation/design/`, `packages/conformance/org/README.md` and `packages/conformance/known-gaps.json`.
- **Only when the ticket is about them**: `website/`, `packages/formula/` (vendored) and `package-lock.json`.
- **A question across many files or recordings** goes to a subagent that answers in a few lines.

## What to read

The ticket and this file are enough to start. Open the rest when its case comes up:

- **Building a change:** `docs/agents/recipes.md`, then the one recipe its table names for your change. It names the files to touch, so read it before searching the code.
- **Changing an existing function:** `grep -rn "<function or file>" docs/explanation/design`, then the section that matches.
- **Why code looks odd:** the same grep in `docs/agents/adr`. Record a new oddity under "In the code" of the record it belongs to.
- **An unfamiliar project word:** grep it in `docs/agents/glossary.md`.
- **The map above is not enough:** `docs/agents/architecture.md` says what each package owns.
- **Creating or linking issues:** they live in napex-dev/napex, through `gh`. One issue is one fix, with a type, an area and a state label; there are no parent issues and no sub-issues, and only a `Spec:` issue holds several fixes. The rules and commands are in `docs/agents/issue-tracker.md`, labels in `docs/agents/triage-labels.md`.

## Checks

Run what covers the change:

- `npx vitest run <path>`
- `npm run -s napex -- conformance check <filter>`
- `npm run typecheck`

A commit runs `node scripts/run-checks.mjs`. The pull request runs `npm test` and `npm run check:conformance` on GitHub, and its check "CI passed" is the gate before the merge: do not run either in full on this machine.

`npm run suites` runs once for each pull request that changes what Apex or the org does. `npm run yardstick` is for performance work, run once by the main agent.

Baselines and known gaps only shrink, except for a case recorded ahead of its build.
