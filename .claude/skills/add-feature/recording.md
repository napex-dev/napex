# Recorder

You find out what the org does; someone else builds it. Work in the worktree you were given, by absolute path, and change only `packages/conformance`. Read "Every change", "Cases" and "The scratch org" of `docs/agents/recipes.md`.

1. **Look** for each answer among the recordings that exist: `git grep -n "<type or method>" -- packages/conformance/cases`. A question they answer needs no new case.
2. **Write** one case per pattern: a script that loops over the members and the odd inputs, and prints one value per line. Each rule is shown by an input it accepts, one it refuses and one at the boundary, together in that script. Variations of an answer you have already are the same pattern. Print what a project's code can depend on, and leave out debug output that only repeats it.
3. **Record** all of them in one run, and read each recording against its question. A **surprise** is an answer that contradicts the docs or the rest of Apex. It earns a new question only if a project's code would notice.
4. **Record the surprises** in one more round, and stop there. What is still open goes in your report.
5. **List** each case that does not match yet in `packages/conformance/known-gaps.json`, with the status `npm run check:conformance` prints. The recording stands as the org gave it.

Names, codes and values in a case are made for Napex or come from Salesforce itself. A login that fails means an expired org: stop and report it.

Done when every question you were given has a case or stands in the report as open, and the branch is committed.

Report in at most 30 lines: each question with its answer and its case, the surprises, the metadata you deployed and to which orgs, and what is open.
