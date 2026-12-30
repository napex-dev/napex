---
name: hunt
description: Hunt for a compile rule of Apex, by asking a scratch org every combination at once. Use when Napex and an org disagree on whether code compiles or on the error text, and the inputs of the rule can be listed.
argument-hint: "<topic or issue number>"
---

# Hunt

One wrong example shows that a rule is wrong. A hunt finds the rule. A topic is one decision of the checker, such as what a `catch` takes. `npm run hunt` lists the commands.

1. **Map.** Write `scripts/hunts/<topic>.json` on the model of `scripts/hunts/throw-and-catch.json`: templates of Apex with slots, and the values of each slot. `second` holds other values for the same slots, **held out** until step 5. Done when the templates cover each place the grammar allows the construct, each error the checker already raises for it, and each form real code writes (grep `~/.cache/napex/suites`).
2. **Ask.** `npm run hunt -- ask <topic>`. A template that always gets the same answer is usually broken Apex: read its message. Done when each template has mixed answers, or one answer for a reason you can name.
3. **State the rule** from `npm run hunt -- rule <topic>`, in one to five sentences. Done when they explain every line; a line they leave out is a slot you have not mapped.
4. **Build** one general condition with the org's exact text, beside the nearest error in `packages/apex/type-checker/src/`. Where the checker is unsure of a type, it stays silent. Done when each difference left in `npm run hunt -- score <topic>` has a named cause.
5. **Prove** it with `npm run hunt -- score <topic> --second`, and repair the rule once. Done when no valid code is refused, and each other difference left is an issue.
6. **Keep.** `npm run hunt -- keep <topic>` writes a case and prints how to record it. Done when `npm run hunt -- check` passes.
