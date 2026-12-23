# napex test

Run your Apex tests: one method, one class or all of them.

```sh
napex test InvoiceServiceTest           # one class
napex test InvoiceServiceTest.addsVat   # one method
napex test --covering InvoiceService    # the tests that name this class
napex test --all                        # everything
```

## Flags

| Flag | What it does |
| --- | --- |
| `--covering` | Run the tests that name these classes, triggers or files |
| `--all` | Run every test class |
| `--coverage` | Show the lines no test runs |
| `--min-coverage <percent>` | Fail below this coverage. Needs `--all` or `--covering` |
| `--lcov <file>` | Write the coverage as LCOV |
| `--junit <file>` | Write the results as JUnit |
| `--allow-gaps` | Do not fail on a Gap |
| `--census` | Go on past each Gap and list them all |
| `--jobs <n>` | Number of threads. Default: your CPU cores |
| `--seed <dir>` | [Seed data](../configuration.md#seed-data) for `SeeAllData=true` tests |
| `--include-packages` | With `--all`, also run the tests in namespaced `--source` folders |
| `--verbose` | Show every method, and each failure in full |

## `--covering`

Runs the test classes that name your class. For a trigger, it runs those that name its object.

A test that only reaches your class through another class is not included, so finish with `--all`.

## `--coverage`

Counts lines as the org does, without a deploy.

```console
$ napex test --all --min-coverage 75

 coverage  82.4% of lines (1204 of 1461) in 64 classes and triggers
   0.0%   0/38  InvoiceJob      force-app/main/default/classes/InvoiceJob.cls
                uncovered 3-61
```

A test that stops at a Gap does not run its last lines, so the number can be too low. The report says when that happens.

## `--allow-gaps`

A Gap fails the run by default, so a green run means every test passed. With this flag, a run whose only problems are Gaps exits with `0`. Failed tests still fail it.

## `--census`

Shows which missing features block the most tests. The numbers after each are the methods it blocks, and the methods only it blocks.

```console
$ napex test --all --census

 platform Gaps 22, methods blocked / methods it alone blocks
     9     7  Test.testInstall(STG_InstallScript, Version, Boolean)
     7     7  type Database.LeadConvert
```

It cannot be combined with coverage or `--junit`.
