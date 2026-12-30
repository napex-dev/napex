# Napex

Napex runs Apex tests and previews Lightning web components on your own machine, with no org. A project's tests pass and fail here exactly as they do in a real org. It is pre-alpha: make a breaking change when it gives a better design.

## Rules

- **Recording or Gap.** Each platform behaviour matches a recording from a real scratch org, or stops with a **Gap**, `NotImplementedError`. Docs and memory tell you what to record; only the recording is evidence. Change the code to match it, never the reverse.
- **Fix the rule, not the case.** A fix explains every answer of its kind, not only the reported one. When a rule's inputs can be listed, ask the org all combinations at once: the skill `hunt` for a compile rule, `docs/agents/recipes/flow.md` for a flow, one script case for the rest.
- **Stay in the ticket.** What its "Done when" does not ask for becomes a Gap, or an issue of its own.
- **Valid code always compiles.** Refusing code the org accepts is the worst wrong answer.
- **Code has no comments**, only one header line per file. Names, types and tests explain it.

## Where code goes

Folders are named for what an org does. From the top layer down:

```text
packages/
  cli/              the napex command
  conformance/      cases recorded in scratch orgs, and the recorder
  lightning/        preview/ of components, data/ for the UI API
  project/          opens an sfdx project, connects the ports, runs the tests
  real-org/         reads a real org through the sf CLI
  apex/             interpreter/  classes/  type-checker/  parser/  values/  model/
  flow/             compiles flows and runs their interviews
  org/src/          the simulated org: jobs/ saving/ querying/ access/ formulas/ records/
  schema/           the standard schema, and source files read into schema
  formula/          vendored formula engine
```

- Import a part only through its `index.ts`, and only downwards (`scripts/import-order.json`). A lower part that needs a higher one declares a **port**, and `project` connects it.
- A native class is an adapter: the org's rules live in the part it calls.
- A test sits with its part, calls the entry and fakes the ports.

## Every change

1. Work in a worktree of its own. In it run `npm ci --ignore-scripts --prefer-offline && npx husky`: without it, imports resolve to the main checkout and the git hooks check nothing.
2. Build by `docs/agents/recipes.md`, and commit. The commit runs the checks.
3. Push, and open a pull request with `Closes #<number>`. Done when its check "CI passed" is green.

## Checks

- `npx vitest run <path>`
- `npm run -s napex -- conformance check <filter>`
- `npm run typecheck`

CI runs `npm test` and `npm run check:conformance` in full, so run only the part that covers your change here. A change to what Apex or the org does also runs `npm run suites`, once, at the end.

## Searching

Most files are cases and recordings, some of them hundreds of KB. Search the source with `git grep -n "<word>" -- packages ':!packages/conformance'`, and the cases by file name with `git grep -l`. Send long output to a file and read its tail.

## Look up when needed

- `docs/agents/recipes.md`: the files to touch for each kind of change
- `docs/agents/architecture.md`: what each package owns
- `docs/agents/glossary.md`: the project's words
- `docs/explanation/design/` and `docs/agents/adr/`: why code is as it is. Grep them for the file or function you change
- `docs/agents/issue-tracker.md`: issues, labels and the board
