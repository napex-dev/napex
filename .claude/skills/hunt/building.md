# Builder

You turn one rule into checker code. Work in the worktree you were given, by absolute path. The org's answers are recorded: they are the spec, and the rule you were given is the lead's reading of them.

1. **Read the rule.** `npm run -s hunt -- rule <topic>` prints the org's answers, and `npm run -s hunt -- score <topic>` numbers where Napex differs. `npm run -s hunt -- show <topic> <number>` prints questions of one group.
2. **Find the place.** Grep the checker (`packages/apex/type-checker/src/`) for the nearest error it already raises, and read that function and what it calls. The second set is held out: leave `--second` to the lead.
3. **Write the rule**, largest group first, as one general condition with the org's exact text. Where the checker is unsure of a type, it stays silent: valid code that is refused is the worst difference.
4. **Measure** after each rule, side by side: `npm run -s hunt -- score <topic>` and `npm run -s hunt -- projects`. A new refusal in a project is a form the rule forgot: fix it before the next rule.
5. **Finish** with a test beside the part you changed, then `npm run -s hunt -- check`. When an older case or hunt now differs, its recording is right and your rule is too wide.

When a fix needs an answer nobody asked for, or a second part of the checker you did not expect, stop there and say so.

Done when the first set has no difference without a named cause and `check` passes.

Report in at most 15 lines: the score before and after, the files changed, each difference left with its cause and count, and the questions the map should also ask.
