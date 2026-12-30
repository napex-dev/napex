---
name: hunt
description: Hunt for a compile rule of Apex, by asking a scratch org every combination at once. Use when Napex accepts code an org refuses, refuses code an org accepts, or words a compile error differently, and the inputs of the rule can be listed.
argument-hint: "<topic or issue number>"
---

# Hunt

One wrong example shows that a rule is wrong. A hunt finds the rule. `npm run hunt` lists the commands. One topic is one decision of the checker, such as what a `catch` takes.

1. **Map.** Write `scripts/hunts/<topic>.json` on the model of `scripts/hunts/throw-and-catch.json`: templates of Apex with slots, and the values of each slot. Cover each place the grammar allows the construct, each error the checker already raises for it, and the forms real code writes (grep `~/.cache/napex/suites`). `second` holds other values for the same slots, **held out** until step 5.
2. **Ask.** `npm run hunt -- ask <topic>`. A template that always gives the same answer is usually broken Apex: read its message and fix it.
3. **State the rule** from `npm run hunt -- rule <topic>`, in one to five sentences that explain every line. A line they do not explain is a slot you have not mapped.
4. **Build it** in `packages/apex/type-checker/src/`, beside the nearest error the checker already raises, as one general condition with the org's exact text. Where the checker is unsure of a type, it stays silent. `npm run hunt -- score <topic>` shows where Napex still differs.
5. **Prove it**, once: `npm run hunt -- score <topic> --second`. Repair the rule for what differs. What still differs after that becomes an issue, except valid code that is refused: that is always fixed.
6. **Keep it.** `npm run hunt -- keep <topic>` writes a case and prints how to record it. Then `npm run hunt -- check` passes.
