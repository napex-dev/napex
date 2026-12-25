# Napex

## Pre Alpha
This package is in pre-alpha and therefore you are allowed and even encouraged to make breaking changes when they improve the functionality and architecture of the app

## Where code goes

To start, read this file, `docs/agents/glossary.md` for the words, and the one recipe of `docs/agents/recipes.md` for your change: a native class or method, a save behaviour, a flow element, a language feature, a conformance case or a scratch-org recording. Read the recipe before searching the code; it names the files and commands.

- A **part** is a folder or package named for what an org does, and its `index.ts` is its one **entry**: import nothing else of it.
- Imports go down only, in the order of `scripts/import-order.json`. A lower part that needs a higher one declares a **port**, and `project` connects it.
- A native class is an adapter: it reads its arguments, calls a part and shapes the result. No org rule lives there.
- Split where the reason to change differs, and join files that change together. File length is not a reason.
- No two files of a name in a package, `index.ts` apart, and no folder named utils, helpers, common, shared, core or platform.
- A test sits with its part and calls the entry, with small fakes for the ports. Delete code, tests and docs that stand in the way of a better design: only the recordings are fixed.
- Write no comments (`npm run check:comments`): a name, a type or a case says it, and a decision goes in a decision record.
- Finish with `npm run typecheck`, `npm test`, `npm run check:structure`, `npm run check:comments`, `npm run check:exports`, `npm run check:paths` and `npm run check:conformance` green. Baselines and known gaps only shrink.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on napex-dev/napex, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

Tickets split from a parent issue (a spec or a map) are native GitHub sub-issues of it (`POST repos/napex-dev/napex/issues/<parent>/sub_issues` with the child's database id), and their blockers are native issue dependencies.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `docs/agents/glossary.md` + `docs/explanation/design/`. See `docs/agents/domain.md`.
