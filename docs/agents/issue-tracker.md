# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --comments`, filtering comments by `jq` and also fetching labels.
- **List issues**: `gh issue list --state open --json number,title,labels --jq '.[] | "\(.number) \(.title) [\([.labels[].name] | join(", "))]"'` with appropriate `--label` and `--state` filters. Read the body of the one you take.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

## Rules for an issue

1. **One issue is one fix.** One pull request can close it. Two causes are two issues, also when one review found both.
2. **No parents and no children.** No sub-issues, no maps and no trackers. The one issue that holds several fixes is a spec.
3. **A spec** has the label `spec` and a title that starts with `Spec:`. It exists only after the idea was grilled and written up as a spec with the user. Its parts are a checklist in its body, not issues.
4. **The title says what changes**, and starts with a verb: Add, Fix, Read, Refuse, Record, Settle.
5. **The body starts with two lines.** `**In short:**` says in plain words what is wrong or missing. `**Impact:**` says how many tests stop there, in which suites, or that none do. Then what is known, `## Where` and `## Done when`.
6. **Three labels, one of each kind**, from the table below.
7. **File a cause, not a symptom.** A failing test whose cause nobody has looked up stays in `scripts/suites-baseline.json`. So does a cause that stops fewer than five tests, unless it holds up a suite of the first milestone or gives a wrong answer in silence.
8. **Search first**, closed issues too: `gh issue list --state all --search "<class or method>"`. Add to the issue that is there. Close a duplicate and name the one that stays.
9. **Close, do not delete.** Commits, decision records and branches name the numbers.

| Kind | Labels |
| --- | --- |
| Type | `bug` (a wrong answer), `enhancement` (missing), `recording` (find out what an org does), `chore` (no behaviour changes), `spec` |
| Area | `area:language`, `area:values`, `area:schema`, `area:soql`, `area:dml`, `area:access`, `area:async`, `area:flow`, `area:formula`, `area:apis`, `area:preview`, `area:tooling` |
| State | `ready-for-agent`, `ready-for-human`, `needs-triage`, `needs-info` ([Triage labels](triage-labels.md)) |

`gh label list` says what each area covers. `blocks-release` comes on top of the three.

## The board

The GitHub Project [Napex](https://github.com/orgs/napex-dev/projects/1) holds the open issues with these fields:

- **Status**: `Todo`, `In Progress` or `Done`. "Every change" in `CLAUDE.md` has the commands that claim a ticket.
- **Lane**: `Factory` has a recipe, can be recorded in a pool org and stays in one class or element. `Workshop` is everything else. `Needs you` waits for a person: a login, a purchase or a private org.
- **Size**: `S`, `M` or `L`.
- **Importance**: `High`, `Medium` or `Low`. `npm run rank-gaps -- <folder of project clones>` ranks missing classes by how many test classes use them directly, then by how many reach them. Rank public projects only: figures from a private org stay out of the board.
- **Tests blocked**: how many tests of the public suites stop at the cause, as in the issue's Impact line.

A small card for missing members covers one class, so that two agents do not edit one file.

## The roadmap

The roadmap is public test suites that must go green. A **milestone** is a group of suites from `scripts/suites.json`, with the same number and name. It holds the causes that stop those suites, and a cause stands in the first milestone it holds up. A suite has no issue of its own: `npm run suites -- <suite>` says what is left, and `scripts/suites-baseline.json` names the tests.

- To choose work, take an open issue of the lowest open milestone, the highest **Tests blocked** first.
- Its pull request runs `npm run suites` with `--update` and commits the baseline.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --comments` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh pr list --state open --json number,title,body,labels,author,authorAssociation,comments` then keep only `authorAssociation` of `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE` (drop `OWNER`/`MEMBER`/`COLLABORATOR`).
- **Comment / label / close**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: resolve with `gh pr view 42` and fall back to `gh issue view 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.

## When a skill wants a map, a parent or child tickets

This repo has none. Write one spec issue by the rules above, with the parts as a checklist in its body, and keep the notes and decisions there. An order between two issues is a native dependency:

```sh
gh api --method POST repos/<owner>/<repo>/issues/<number>/dependencies/blocked_by -F issue_id=<database id of the blocker>
```
