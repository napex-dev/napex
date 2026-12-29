---
name: hunt
description: Hunt for a compile rule of Apex, by asking a scratch org every combination at once. Use when Napex accepts code an org refuses, refuses code an org accepts, or words a compile error differently, and the inputs of the rule can be listed.
argument-hint: "<topic or issue number>"
---

# Hunt

One wrong example shows that a rule is wrong. A hunt finds the rule. You are the **lead**: you choose what to ask and read what comes back. `npm run hunt` writes the questions, asks the org, compares, groups and checks. A fresh **builder** writes the checker code. Your context holds the map, the rule and the scores, and nothing else.

Runtime behaviour (values, order, exceptions) is out of this skill: record it as cases, by `docs/agents/recipes.md`.

Run `npm run hunt` for its commands. Everything it prints is already short, so read it whole; what it groups, take as grouped. When a question about the answers needs a script of your own, add it to `scripts/hunt.ts` instead: the next hunt has it too.

## 1. Map

Write `scripts/hunts/<topic>.json` on the model of `scripts/hunts/throw-and-catch.json`. It holds **templates** of Apex with slots, and the values of each slot. The command asks every combination, so you list, and never write a question by hand.

- A template under `methods` is one line and its method is named `m`: `void m({T} a) { throw a; }`. One under `classes` is a whole class named `{C}`, for errors of a declaration.
- A slot takes a list of values, or a shared list by name: `"@types"`. Shared lists live in `scripts/hunts/lists.json` and hold one of each kind; a kind that is missing there goes there.
- `second` fills the same slots with other values. It is **held out**: it proves the rule later.

A topic is one decision of the checker, such as what a `catch` takes. Several decisions are several hunts. "Declarations" as one hunt filled three contexts.

Take the templates from these, in turn, so that none depends on what you happen to think of:

1. each place the grammar lets the construct stand, from its node in `packages/apex/parser/src/`;
2. each error the checker already raises for it;
3. each form real code writes: grep the suites in `~/.cache/napex/suites`. Forms nobody asked about are where valid code got refused, such as a `final` field filled by its own getter;
4. where the rule could depend on two things, both as slots of one template.

Done when all four have been walked, and `about` names what the map leaves out.

## 2. Ask

`npm run hunt -- ask <topic>`. It is check-only, so the org keeps nothing. It asks what is new and keeps every answer in `~/.cache/napex/hunts/`, so extend the map freely.

A template with **always the same answer** is usually broken Apex: read the message under it. Fix the template and ask again. Done when each template is either mixed or the same for a reason you can name.

## 3. Read the rule

`npm run hunt -- rule <topic>` prints what the org answers for every combination, joined where the answers are equal. When that is long, `npm run hunt -- accepts <topic>` prints only what the org takes, as one table for each template. State the rule in one to five sentences that explain **every line**. A line it does not explain is a slot you have not mapped: go back to step 1 with it.

Then `npm run hunt -- score <topic>` shows where Napex differs. No differences means there is nothing to build: go to step 5.

## 4. Build

Dispatch one builder in this worktree, with a prompt of four things: the absolute path of [building.md](building.md), the absolute path of the worktree, the topic, and your rule. It reads the code, so you do not have to.

One builder at a time: rules share the checker's files. A builder that returns unfinished is followed by a fresh one with its report.

Done when the first set has no difference without a named cause, and none where only Napex refuses.

## 5. Open the second set

`npm run hunt -- score <topic> --second`, once, by you. The command keeps the score from this moment, and that number is the honest one.

New differences mean the rule was too narrow. Restate it, and give a fresh builder the restated rule. The second set now shapes the rule too, so put new values in the map for what changed, and look at how those score.

## 6. Close

1. `npm run hunt -- keep <topic>` writes a thin case. Record it, then check it, with the commands it prints.
2. `npm run hunt -- check` passes.
3. `npm run suites` once: `check` cannot see a value whose type got lost.
4. The pull request gives both sets before and after, the second set when opened, and each cause left with its count. Each cause left becomes an issue.

Done when all four are, and no valid code is refused anywhere.
