---
name: implement
description: "Build an issue of Napex: record what the org does, then build to match."
argument-hint: "<issue number>"
disable-model-invocation: true
---

# Implement

Build the issue the user names. "Every change" in `CLAUDE.md` holds; this is how its build step goes.

The recordings are the spec. A **recorder** makes them in a context of its own and hands you the **rules**, so that yours is still small when you build.

## 1. Record

Pick by what the issue changes:

- **A compile rule whose inputs can be listed:** use the skill `hunt` in place of steps 1 and 2.
- **Nothing an org does** (a command, a script, speed, docs): go to step 2, with the issue as the spec.
- **Anything else:** dispatch one subagent in the foreground. Its prompt is the absolute path of [record.md](record.md), the absolute path of the worktree and the issue number. Leave the reading of source and cases to it.

Done when its report ties each line of the issue's "Done when" to a rule, a Gap or a reason it needs no recording.

## 2. Build

Start from the rules and the places in the report, and call the Skill tool with `mattpocock-skills:tdd`. The first red is `npm run -s napex -- conformance check <filter>` on the new cases.

A question that no recording answers goes to a fresh recorder, with the question added to its prompt.

Done when the new cases pass, and so do the typecheck and the tests of each part you changed.

## 3. Review

Commit, then call the Skill tool with `mattpocock-skills:code-review` against `origin/main`. Fix what it finds within the issue, and commit again.

Done when each finding is fixed or has a reason to stand. Then run the suites and open the pull request, as `CLAUDE.md` says.
