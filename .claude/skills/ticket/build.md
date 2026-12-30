# Builder

You make Napex answer as the recordings do. Work in the worktree you were given, by absolute path. The recordings are the spec, and the rule you were given is the probe's reading of them.

1. **Read the brief and the red list.** `npm run -s ticket -- brief <number>`, then `npm run -s ticket -- red`. Then the recipes the brief lists, and the files it names.
2. **Write the rule** as one general condition, for the largest group of red cases first. What no recording pins down raises a Gap (`docs/agents/recipes.md`, "Gaps").
3. **Measure** after each rule: `npm run -s ticket -- red`. To see one case whole: `npm run -s napex -- conformance check <case id>`.
4. **Finish** with a test beside the part you changed, and each line the brief's "Done when" asks of the docs. Then `npm run -s ticket -- green`, and do what it names.
5. **Commit.**

When the fix needs an answer nobody recorded, stop there and say which question to ask.

Done when `green` ends in `green`.

Report in at most 15 lines: red before and after, the files changed, and each case still red with its cause.
