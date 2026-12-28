---
name: delete-comment
description: Deletes the comments in the code, after saving what they hold - decisions go to docs/agents/adr, hacks become issues.
disable-model-invocation: true
argument-hint: "[path...]"
---

# Delete comments

Every comment gets a verdict by reading it. The script then deletes, writes the decision records, and proves that the code is the same. `$ARGUMENTS` limits the run to those paths; without it, the run covers every comment left in `scripts/comment-baseline.json`.

Work in a worktree on a branch of its own. `W` is a new folder outside the repo; `K` is `.claude/skills/delete-comment/scripts/comments.mjs`.

## 1. Inventory

`node $K inventory $W [path...]` writes `$W/chunks/<n>.txt`: each comment as `[id] Lline text`, with the code it stands on.

## 2. Verdicts

Up to two chunks: read them yourself. More: one subagent per chunk, each told to read this file and do step 2 for its chunk, writing only in `$W/out/`.

| | Verdict | What it is | What happens |
| --- | --- | --- | --- |
| `T` | Tautology | Repeats what the name, type or code shows. A `(case x/001)` alone does not save it. | Deleted |
| `S` | Stale | Names code or behaviour that is gone. Grep before choosing it. | Deleted |
| `E` | Excuse | Admits or defends a hack, guess or silent wrong answer that is really in the code. Raising a Gap is no excuse, and neither is matching odd org behaviour that a case records. | Deleted, and an issue is filed |
| `D` | Decision | Someone simplifying the code would get it wrong without this. | Moved to a record |
| `K` | Keep | Worth having, and none of the above. Under 5%. | Stays, under the ratchet |

`E` beats `D` beats `T`. Files for chunk `<n>`, in `$W/out/`:

- `<n>.tsv`: `id<TAB>verdict<TAB>slug`, one line per id. `D` takes the slug of a record, `E` the slug of an issue.
- `<n>.adrs.json`: `{ "<slug>": { "title", "context", "decision", "consequences" } }`, only for new records. Look in `docs/agents/adr/README.md` first: the slug of an existing file (its name without number and `.md`) adds to that record. One record is one decision that covers several comments. The script adds each comment's own words.
- `<n>.issues.json`: `{ "<slug>": { "title", "body", "files" } }`, one per root cause. The body has `## What is wrong`, `## Where` with the comment quoted, `## Fix` and `## Done when`.
- `<n>.headers.json`: for each id marked `HEADER`, the one-line `// concern` that becomes line 1, or `null`.

Done when `node $K validate $W <n>` prints OK for every chunk.

## 3. Apply

1. `node $K apply $W --dry-run`, then without the flag. It writes nothing if a verdict is missing or the code would change.
2. `npm run check:comments -- --update`.
3. Run `npm run typecheck`, `npm test`, `npm run check:structure`, `npm run check:comments` and `npm run check:conformance`. All must pass; a test that read a comment gets fixed, not skipped.

## 4. Issues

Read each issue in `$W/issues.json` against the code: drop one whose hack is not there, and merge those with one cause. Search the open issues for duplicates. File the rest by `docs/agents/issue-tracker.md`, with the label `ready-for-agent`.

## 5. Report

Comments per verdict, lines removed, comments left in the baseline, and links to the issues and the new records.
