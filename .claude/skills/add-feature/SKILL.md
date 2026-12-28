---
name: add-feature
description: Adds a Salesforce feature to Napex, from questions to one pull request. Run it again to continue.
disable-model-invocation: true
argument-hint: "<feature or issue number>"
---

# Add a feature

Add `$ARGUMENTS`. You are the **lead**: you plan, dispatch subagents and join their work. They read the recordings and the code; you keep the **ledger**, so your context stays small enough to see the feature through.

## The ledger

The ledger is `.claude/features/<name>.md` on the branch `feature/<name>`. It is the only memory a later session, or you after a compaction, can count on. It holds:

- the goal, and each member as in or out
- the decisions
- the questions, each with its answer and its case or Gap
- the parts, each with its cases, its files and one state: `waiting`, `running`, `joined`

Commit it at every change of state, and then tell the user one line: `Build 4 of 18: reading credentials`.

**To start**, look for the branch, here and on `origin`. If it exists, enter its worktree, read the ledger and go on from the first step that is not done; a part left `running` is checked in its worktree before it is dispatched again. Otherwise make a worktree on a new branch from `origin/main`, under `.claude/worktrees/`.

An issue number brings its body along. Of a `Spec:` issue, the checklist names the parts, and a closed issue it links to is the brief of that part.

## 1. Plan

1. List the members of the feature: `npm run -s napex -- docs <Class>`, what Napex has of them already, and who uses them in public projects (`npm run -s rank-gaps -- <folder of clones>`).
2. A member is **in** when a public project or the user needs it, or an in member stands on it. The rest is out and raises a Gap.
3. For each in member, write the questions a project's code or tests depend on: values and nulls, the common errors, the order of results, what a save or a rollback leaves behind. A guess from Java or from the rest of Apex shapes a question and is never its answer.
4. A **family** (types that share a base, such as those of one namespace) gets its general questions once: JSON, equality, printing, enums, construction. When a decision record or the cases answer them already, one case that loops over the new types confirms it.
5. Ask the user only what is theirs to choose: scope, and a login, purchase or setting that needs a person.

Show the plan in the chat, at most 20 lines: what is in, what is out, how many questions, what the user has to do. Done when the user approves it and it is in the ledger. This is the one approval: from here to the pull request you go on by yourself.

When a handful of cases covers the feature, do steps 2 to 4 yourself by `docs/agents/recipes.md`, without subagents, and go to step 5.

## 2. Record

Group the questions that share members and org metadata, and dispatch one **recorder** per group, each on [recording.md](recording.md). Groups that add metadata to the org run one after another; the others run side by side.

Join each result, and write its answers in the ledger. A surprise that changes what an in member does gets one more round. What is still open after that round is a Gap.

Done when every question has a case or a Gap in the ledger, and the recordings are on the feature branch.

## 3. Cut

Cut the unbuilt cases into parts:

- What several cases stand on is part 1, and it is joined before the others start.
- Two parts that run side by side own different files. Lists that every part adds a line to (`packages/conformance/known-gaps.json`, `packages/apex/classes/src/native-classes.ts`) do not count.
- A part holds at most 200 KB of cases with their recordings (`wc -c`). Recordings fill a builder's context faster than code does. Within that, fewer and larger parts are better: each one pays for a fresh start.

Done when every unbuilt case stands in exactly one part, with its files and its recipe.

## 4. Build

Dispatch one **builder** per part, each on [building.md](building.md), at most three at a time. Start the next as soon as one is joined.

Done when every part is `joined`.

## 5. Check

1. Merge `origin/main` into the feature branch.
2. Run what covers the feature, by "Checks" in `CLAUDE.md`; the full run is the pull request in step 6. Then run `napex test --all --json` in the public projects that use the feature, with this branch and with `origin/main`: what passed before still passes.
3. Dispatch a fresh reviewer with only the goal, the diff against `origin/main`, `CLAUDE.md` and `CODING_STANDARDS.md`. It reports where the diff breaks a standard, answers without a recording, or misses the goal.

Done when each finding is fixed or has a reason in the pull request, and what covers the feature passes on the last commit.

## 6. Hand over

1. Move what the code cannot say from the ledger to the decision records, and delete the ledger.
2. Push, and open one pull request with the template. It says what now works, the before and after counts of the public projects, the Gaps left, and any check that did not pass. Name the issues it closes.
3. Remove the worktrees and branches of the parts, after each is joined.

Done when the pull request is open. Give the user its link, and merge it when they say so.

## Dispatching

- Give each subagent a worktree and branch of its own, made from the feature branch: `git worktree add .claude/worktrees/<name>-<part> -b feature/<name>-<part> feature/<name>`.
- Its prompt is the absolute path of that worktree, the absolute path of its brief, and its part of the ledger: questions or cases, files, recipe, and the decisions that bind it. It gets no pointer to the whole ledger.
- Use Sonnet. A part that comes back unfinished twice goes to Opus.
- To **join** a part: merge its branch into the feature branch, renumber cases that clash, run `npm run -s napex -- conformance check <its cases>`, and read its report. Leave its diff to the reviewer.
- A part that comes back unfinished goes to a new subagent in the same worktree, with the report of the last one.
