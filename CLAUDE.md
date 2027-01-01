# Napex

Napex runs Apex tests and previews Lightning web components on your own machine, with no org. A project's tests pass and fail here exactly as they do in a real org. It is pre-alpha: make a breaking change when it gives a better design.

## Rules

- **Recording or Gap.** Each platform behaviour matches a recording from a real scratch org, or stops with a **Gap**, `NotImplementedError`. Docs and memory tell you what to record; only the recording is evidence, and the code changes to match it.
- **Hunt for the rule.** A fix explains every answer of its kind, not only the reported one. When a rule's inputs can be listed, ask the org every combination at once.
- **Stay in the ticket.** Its "Done when" is the scope. Anything else you find becomes a Gap or an issue of its own.
- **Valid code always compiles.** Refusing code the org accepts is the worst wrong answer.
- **Names, types and tests explain the code.** The one comment in a file is its header line.

## Where code goes

Folders in `packages/` are named for what an org does. `org` is the simulated org and knows no Apex; `apex` is the language; `project` connects them.

- Import a **part** through its `index.ts`, and only downwards in `scripts/import-order.json`. A part that needs a higher one declares a **port**, and `project` connects it.
- A native class is an adapter: the org's rules live in the part it calls.
- A test sits with its part, calls the entry and fakes the ports.

## Every change

1. **Issue.** When the change has one, take it: assign it and show it as In Progress, with the commands in `docs/agents/issue-tracker.md`.
2. **Worktree.** Work in one of its own; a session that starts in a worktree stays there. Done when it has `node_modules` and `.husky/_`, which `npm ci --ignore-scripts --prefer-offline && npx husky` makes. Without them, imports resolve to the main checkout and the git hooks check nothing.
3. **Build** by the recipe for your change in `docs/agents/recipes.md`. Done when these pass for what you changed; CI runs them in full:
   - `npx vitest run <path>`
   - `npm run -s napex -- conformance check <filter>`
   - `npm run suites`, once, when Apex or the org behaves differently
4. **Pull request**, with `Closes #<number>`. Done when its check "CI passed" is green.

## Searching

Nine tenths of the files are cases and recordings, some of them hundreds of KB. Find the lines first, then read only those.

- **A symbol:** the `LSP` tool gives its definition, its references and the symbols of a file. Load it with `ToolSearch` when it is deferred.
- **Any other text:** `git grep -n "<word>" -- packages ':!packages/conformance'`, and the cases by name with `git grep -l`.
- **Reading:** print the ranges you need, under 10,000 characters a call. Check several files with `wc -c` before you print them whole.
- **Tests and logs:** send the output to a file and read the failures.
- **Output that was cut:** run a narrower command. A hook refuses to page through the saved file.

## Read when

- **Code looks odd, or you change a decision:** grep `docs/agents/adr/` and `docs/explanation/design/` for the file or function
- **You cannot tell which package owns something:** `docs/agents/architecture.md`
- **A project word is unfamiliar:** grep `docs/agents/glossary.md`
- **You pick, write or label an issue:** `docs/agents/issue-tracker.md`
