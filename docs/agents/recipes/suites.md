# The suites and the yardstick

"Checks" in `CLAUDE.md` says when to run them. Run them when the code is done: a run that saw the code change is refused. Each waits while another agent runs one on this machine.

## Suites

`npm run suites` runs the public projects of `scripts/suites.json` and says how many tests each milestone has left. `-- --fetch` clones them first, into `~/.cache/napex/suites`; `-- <suite>` runs one.

- It fails when a test that passed in `scripts/suites-baseline.json` no longer does.
- When more pass, `-- --update` writes the new baseline, which goes into the same pull request.
- A test that an org fails too goes under `failsInOrg` of its suite, with the path of the recording that shows it.

## Yardstick

`npm run yardstick -- --against <checkout>` compares passes and speed with a second checkout that has its own `node_modules`, such as a worktree of `origin/main`. It fails on a lost result or a time over its limit. A time difference is sure when every round falls on the same side, on an otherwise idle machine.

## Private projects

With `S` the checkout under test and `P` the `private/` folder of the main checkout (a worktree has none), run `NAPEX_NO_RC=1 $S/bin/napex test --all --json > <file>` in:

- a clone of Nebula Logger
- `$P/vendor/btcdev/soql-lib`
- `$P/vendor/btcdev/dml-lib-4.0.0`

`jq '.summary.methods, .summary.gaps' <file>` shows the counts and the Gaps, ranked by methods.
