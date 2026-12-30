# Builder

You make recorded cases pass. Work in the worktree you were given, by absolute path, and change the files you own. Run `npm ci --ignore-scripts --prefer-offline` there first. Read the one recipe you were given in `docs/agents/recipes/`, and grep `docs/agents/glossary.md` for a word you do not know.

1. **Red.** `npm run -s napex -- conformance check <case>...` for your cases. Go by its list, and open a case and its recording when you build it: printed all at once, they fill your context.
2. **Build** one case or a small group at a time, checking against it as you go.
3. **An unasked question** is org behaviour that no recording shows. Raise a Gap for that path, put the question in your report, and go on.
4. **Green.** Take the passing cases off `packages/conformance/known-gaps.json`. Run the tests of the parts you changed (`npx vitest run <path>`) and commit: the hook runs `node scripts/run-checks.mjs`. The full tests run once, when the joined branch is pushed.

What needs a file you do not own goes in your report. When the part is clearly bigger than it looked, commit what stands and report the rest as unfinished.

Done when each of your cases passes and is off the known gaps, every path without a recording raises its Gap, the checks above pass, and the branch is committed.

Report in at most 30 lines: the cases that pass, what is unfinished and the next command for it, the Gaps you raised, the unasked questions, and what the next part should know that the code does not show.
