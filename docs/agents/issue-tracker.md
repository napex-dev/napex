# Issue tracker

Issues and specs are GitHub issues in napex-dev/napex. Use `gh`: `gh issue view <number> --comments` fetches a ticket.

## Rules for an issue

1. **One issue is one fix**, closed by one pull request. No sub-issues and no trackers. Only a `Spec:` issue holds several fixes, as a checklist in its body.
2. **The title says what changes**, and starts with a verb.
3. **The body** opens with `**In short:**` (what is wrong or missing) and `**Impact:**` (how many tests stop there). Then what is known, `## Where` and `## Done when`.
4. **Three labels**, one of each kind below.
5. **File a cause, not a symptom.** A failing test nobody has looked into stays in `scripts/suites-baseline.json`.
6. **Search first**, closed issues too. Close, do not delete.

| Kind | Labels |
| --- | --- |
| Type | `bug` (a wrong answer), `enhancement` (missing), `recording` (find out what an org does), `chore`, `spec` |
| Area | `area:*`; `gh label list` says what each covers |
| State | `ready-for-agent`, `ready-for-human`, `needs-triage`, `needs-info`, `wontfix` |

`ready-for-human` is for what needs a person's hands: a login, a purchase, a private org. A design question is `ready-for-agent`: decide it, and write the decision on the issue. `blocks-release` comes on top.

## The roadmap

A milestone is a group of public test suites that must go green (`scripts/suites.json`). To choose work, take an open issue of the lowest open milestone, the highest **Tests blocked** on the [board](https://github.com/orgs/napex-dev/projects/1) first. Its pull request runs `npm run suites -- --update` and commits the baseline.

To show an issue as In Progress on the board:

```sh
gh issue edit <number> --add-assignee @me
item=$(gh project item-add 1 --owner napex-dev --url https://github.com/napex-dev/napex/issues/<number> --format json --jq .id)
gh project item-edit --id "$item" --project-id PVT_kwDOFjgnL84BxHXD --field-id PVTSSF_lADOFjgnL84BxHXDzhvA3rQ --single-select-option-id 47fc9ee4
```
