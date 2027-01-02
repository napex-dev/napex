# Run tests in CI

Run your Apex tests on every pull request. No org, no login, no secrets.

## GitHub Actions

Add a workflow file, `apex.yml`, to `.github/workflows`:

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
      - uses: napex-dev/napex-action@v1
        with:
          version: 0.6.0
          args: --all
```

Failures, Gaps and coverage show on the page of the workflow run. [The Action's README](https://github.com/napex-dev/napex-action#readme) has every option.

## Other CI systems

### Install

```sh
npm install --prefix ../napex-ci @napex/cli@0.6.0 --omit=optional
```

This puts Napex outside your project. `--omit=optional` leaves out what only `napex preview` needs. npm ignores it with `-g`.

### Run

```sh
../napex-ci/node_modules/.bin/napex test --all --junit reports/junit.xml --lcov reports/lcov.info
```

Point your CI system at the two files. They are written when tests fail too.

| File | Read by |
| --- | --- |
| `--junit` | The test view of your CI system |
| `--lcov` | Codecov, SonarQube and editors |

## Choose what fails the build

| You want | Add |
| --- | --- |
| Every test to pass | Nothing. This is the default |
| Gaps not to fail it | `--allow-gaps` |
| A minimum coverage | `--min-coverage 75` |
| A test that never ends to stop sooner than after 60 seconds | `--timeout 20` |

With `--allow-gaps`, the JUnit file shows a Gap as `skipped`. The [exit codes](../reference/cli/index.md#exit-codes) are in the CLI reference.
