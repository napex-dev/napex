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
| `--trace` | Print the [steps of every save](run.md#follow-a-save) under each method |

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

Of the two lines of an `Integer` increment by 1 written over two lines, the org leaves one uncovered, not always the same one. The report lists such pairs under the rows, and in `units[].unnamed` with `--json`; the counts and the percentage agree with the org.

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

## `--json`

One document, the same for one class and for many. The keys in brackets are there only with their flag.

| Key | What it holds |
| --- | --- |
| `summary` | Classes: `classes`, `passing`, `failing`, `notImplemented`, `empty`, `compileErrors`, `crashed`. `methods`: `total`, `pass`, `fail`, `notImplemented`. `gaps`: each `feature`, the `classes` and `methods` it blocks and an `example`. `ms` |
| `classes` | By name: `target`, `className`, `status`, `compileProblem`, `error` (`message`, `frames`), `ms` and `methods` |
| `classes[].methods` | `name`, `outcome` (`Pass`, `Fail`), `message`, `stackTrace`, `ms`, and where they apply `notImplemented`, `seeAllData`, `census` and `debug` (with `--trace` or `--verbose`: `line`, `level`, `message`) |
| `warnings` | What the run had to say beside the results |
| [`covering`] | `units` asked for, and the `uncovered` ones no test class names |
| [`census`] | `methods`, `blocked`, `gaps`, `projectData` and `compileErrors` |
| [`coverage`] | `total` (not for chosen tests), `units`, `stoppedAtGap`, `crashedOrNotCompiled` |

`status` is `pass`, `fail`, `not-implemented`, `compile-error`, `crash` or `empty`. A run that cannot start prints `{ "error": "..." }`. A command line that is refused (exit `2`) prints only to stderr.
