# Running tests in CI

Napex runs a project's Apex tests on a CI runner with no org, no login and no secrets. The runner needs Node.js 24 or newer and your source.

```sh
npm install --prefix ../napex-ci @napex/cli@0.1.1 --omit=optional
../napex-ci/node_modules/.bin/napex test --all --junit reports/junit.xml --lcov reports/lcov.info
```

This installs Napex into a folder of its own, so your project's files are not touched. Name the version, so that a new release cannot turn a pull request red. A project that has Napex as a [dev dependency](getting-started.md#1-install) runs `npm ci` and then `npx napex` instead. The examples below write `napex` for either.

## Report files

- `--junit <file>` writes the results for the CI system to show: one suite per test class and one case per method.
- `--lcov <file>` writes line coverage, with paths from the project folder, for Codecov, SonarQube, `genhtml` and editors.

Both come from the same run as the normal output, missing folders are created, and both are written when tests fail too. Upload them in a step that runs after a failure. [The CLI reference](cli.md#--junit) has what each outcome looks like in the JUnit file.

## Gaps

A Gap is something Napex cannot run yet: the method stops with `not implemented: <feature>`. By default a Gap fails the run, so a green run means every test passed. With `--allow-gaps` a run whose only problems are Gaps passes:

```sh
napex test --all --junit reports/junit.xml --lcov reports/lcov.info --allow-gaps
```

The number of Gaps is still printed, and the JUnit file shows each as `skipped`. A failed test, a class that does not compile and a missed `--min-coverage` still fail the run. To make it the project's choice for every run, put `--allow-gaps` on a line of its own in the project's [`.napexrc`](configuration.md#napexrc).

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Every test passed, or with `--allow-gaps` only Gaps did not |
| `1` | A failed test, a Gap, a class that did not compile or crashed, or coverage under `--min-coverage` |
| `2` | A usage error, such as an unknown flag or no `sfdx-project.json` |

## A smaller install

Only [`napex preview`](preview.md#optional-dependencies) needs Napex's optional dependencies, so a test job can leave them out:

```sh
npm install --prefix ../napex-ci @napex/cli@0.1.1 --omit=optional
```

npm ignores `--omit=optional` for a global install (`npm install -g`), which therefore gets everything. In a project's own install, `npm ci --omit=optional` leaves out the optional dependencies of every package in the project, not only Napex's. Use it only when the rest of the project does without them.

## GitHub Actions

```yaml
name: Apex tests
on: pull_request

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm install --prefix "$RUNNER_TEMP/napex" @napex/cli@0.1.1 --omit=optional
      - run: '"$RUNNER_TEMP/napex/node_modules/.bin/napex" test --all --junit reports/junit.xml --lcov reports/lcov.info --allow-gaps'
      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: apex-test-reports
          path: reports/
```

Other CI systems run the same two commands, with a folder of their own in place of `$RUNNER_TEMP`, and read the same two files.
