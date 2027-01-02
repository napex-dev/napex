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
| `--heap <mode>` | What to do about a test [over the heap limit](#heap): `warn` (default), `strict` or `off` |
| `--timeout <seconds>` | Stop a test that [takes longer](#timeout). Default: `60`. `off` lets it run on |
| `--seed <dir>` | [Seed data](../configuration.md#seed-data) for `SeeAllData=true` tests |
| `--include-packages` | With `--all`, also run the tests in namespaced `--source` folders |
| `--verbose` | Show every class and method, every Gap and every warning |
| `--trace` | Print the [steps of every save](run.md#follow-a-save) under each method |

## What it prints

In a terminal, a progress bar fills up while the tests run. Failures appear as they happen. The result comes after them, with Gaps and warnings as notes below it.

```console
$ napex test --all

 ✗ InvoiceServiceTest › addsVat
   VAT is added
   expected 125.00   got 100.00
   force-app/main/default/classes/InvoiceServiceTest.cls:12

 ✗ 1 failed · 211 passed                                    1.4 s
```

A test that stops before it can pass or fail is listed apart, by who can fix it:

| Heading | What it means |
| --- | --- |
| **Setup**, above the result | Your project lacks something the test needs, such as a package that is not loaded. The line under it says how to fix it |
| **Gaps**, below the result | Napex does not support something the test uses yet |

A test that would have started something you [left out](../configuration.md#what-to-leave-out) is not a plain pass. The result counts such tests, and **Left out** below it names them. `--verbose` lists them all.

**Warnings** name what may make a result differ from your org, such as flows without a trigger order. The report gives their number, and `--verbose` lists them.

With `--all` and `--covering`, a test class without test methods does not count. One you name yourself fails the run.

Without a terminal, in CI and in a pipe, the same report comes without the progress bar.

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

A Gap fails the run by default, so a green run means every test passed. With this flag, a run whose only problems are Gaps, or tests that stopped at a setup problem, exits with `0`. Failed tests still fail it.

## `--census`

Shows which missing features block the most tests. The numbers after each are the methods it blocks, and the methods only it blocks.

```console
$ napex test --all --census

 platform Gaps 22, methods blocked / methods it alone blocks
     9     7  Test.testInstall(STG_InstallScript, Version, Boolean)
     7     7  type Database.LeadConvert
```

It cannot be combined with coverage or `--junit`.

## Heap

`Limits.getHeapSize()` is approximate: near the org's number, not equal to it. `--heap` says what happens to a test that holds more than the limit, 10 MB or 25 MB in an async job:

| Mode | What happens |
| --- | --- |
| `warn` | The test keeps its result, and a warning gives its highest number: `about 24 MB heap, limit 10 MB (approximate)`. The default |
| `strict` | `System.LimitException` where an org throws it. An org looks only after every 50 MiB of allocations, so a test can hold more than the limit and pass, with the warning |
| `off` | Nothing is counted, and `getHeapSize()` returns `0` |

## Timeout

Napex stops a test method that has run for 60 seconds and goes on with the next. The test fails, whatever the code catches, and the report shows the line it was at:

```console
 ✗ InvoiceServiceTest › retries
   Napex stopped this test after 60 s, which is no limit of an org. --timeout changes how long a test may take
   force-app/main/default/classes/InvoiceService.cls:31
```

Each method has the time to itself, and so has `@TestSetup`, which fails every method of its class when it is stopped. The time is real time on your machine, not the org's CPU time.

Napex looks at the time at each loop turn, call and flow step. One call that never comes back, such as a regular expression that takes forever, is not stopped. A loop that also fills the memory may end the run before the 60 seconds are up; a lower `--timeout` names its test.

## `--json`

One document, the same for one class and for many. The keys in brackets are there only with their flag.

| Key | What it holds |
| --- | --- |
| `summary` | Classes: `classes`, `passing`, `failing`, `notImplemented`, `empty`, `compileErrors`, `crashed`. `methods`: `total`, `pass`, `fail`, `notImplemented`, and `setup`, those of `notImplemented` that stopped at a setup problem, and `leftOut`, those that would have started something left out. `gaps`: each `feature`, its `kind` (`gap`, `setup`, `compile-error`), the `classes` and `methods` it blocks, an `example`, and `canLeaveOut` where `--leave-out` gets past it. `setup`: each `problem`, its `fix`, the `classes` and `methods` it blocks, and the class names in `stops`. `ms` |
| `classes` | By name: `target`, `className`, `status`, `compileProblem`, `error` (`message`, `frames`), `ms` and `methods` |
| `classes[].methods` | `name`, `outcome` (`Pass`, `Fail`), `message`, `stackTrace`, `ms`, `peakHeap` (approximate bytes, not with `--heap off`), and where they apply `notImplemented`, `stoppedBy` (`gap` or `setup`), `canLeaveOut` (what `--leave-out` takes to get past the Gap), `leftOut` (what was left out and would have started), `timedOut` (`true` when [`--timeout`](#timeout) stopped it), `seeAllData`, `census` and `debug` (with `--trace` or `--verbose`: `line`, `level`, `message`) |
| `warnings` | What the run had to say beside the results |
| [`covering`] | `units` asked for, and the `uncovered` ones no test class names |
| [`census`] | `methods`, `blocked`, `gaps`, `projectData` and `compileErrors` |
| [`coverage`] | `total` (not for chosen tests), `units`, `stoppedAtGap`, `crashedOrNotCompiled` |

`status` is `pass`, `fail`, `not-implemented`, `compile-error`, `crash` or `empty`. A run that cannot start prints `{ "error": "..." }`. A command line that is refused (exit `2`) prints only to stderr.
