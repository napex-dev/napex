# CLI reference

```
napex <command> [arguments] [flags]
```

Run it from inside your Salesforce project: Napex finds `sfdx-project.json` by walking up from the working folder, and a run outside one stops with a usage error (exit `2`). Every command accepts `--json`, which prints structured output for scripts and agents. A command that finds problems exits with code `1`; `check` exits `3` when metadata is missing. A usage error exits with code `2`.

| Command | What it does |
| --- | --- |
| [`run`](#run) | Runs an Apex script, like anonymous Apex |
| [`test`](#test) | Runs test classes or methods |
| [`preview`](#preview) | Shows the project's Lightning web components live in a browser |
| [`gaps`](#gaps) | Lists unsupported features a test class can reach, or the whole project uses |
| [`check`](#check) | Type checks the project and lists the metadata it is missing |
| [`package add`](#package-add) | Writes a managed package's signatures to a file |
| [`fake`](#fake) | Writes an Apex fake for a package class |
| [`docs`](#docs) | Looks up what Salesforce's guides say about a class, member or topic |
| [`cache clear`](#cache-clear) | Empties this project's cache |
| [`conformance`](#conformance) | Checks or records conformance cases |

## Project flags

These flags shape the schema and the user of a run. `run`, `test`, `preview`, `gaps`, `check` and `fake` take them, on the command line or one per line in a [`.napexrc`](configuration.md#napexrc). The command line wins over every file.

| Flag | Meaning |
| --- | --- |
| `--source <namespace>=<folder>` | A source folder loaded under a namespace, so `btcdev.Foo` resolves. Repeatable: every `.napexrc` adds its folders, and the command line replaces them all. Its test classes run only with `--include-packages`. `=<folder>` (no namespace) loads a folder of the project's own metadata, such as what a CI deploys from outside `packageDirectories`; objects in metadata API format (`objects/Account.object`) are read as well as source format |
| `--package <file>` | A managed package's signatures, from `package add --output`. Its methods return null. Repeatable, as `--source` |
| `--fakes <dir>` | Apex fakes, `<dir>/<Namespace>/<Class>.cls`, which override the stubs |
| `--key-prefix <Object__c>=<abc>` | The key prefix the org assigned to a custom object, for source that holds a record Id of it (a flow's formula). Without it the object gets a prefix made from its name. Repeatable |
| `--person-accounts`, `--multi-currency`, `--enhanced-email`, `--contacts-to-multiple-accounts`, `--product-schedules` | An org setting: bare or `=on` turns it on, `=off` turns it off. Without a flag a setting has the value of a fresh scratch org. [Details](configuration.md#org-settings) |
| `--locale <da_DK>`, `--timezone <Europe/Copenhagen>`, `--currency <DKK>` | The org's and the running user's defaults. `--currency` is accepted and read by nothing yet ([details](configuration.md#the-running-user-and-setup-records)) |
| `--user-name <name>`, `--role <name>`, `--assign-perms <a,b>`, `--assign-psg <a,b>` | The running user: username, role (a `*.role-meta.xml` in source), and the permission sets and permission set groups it is assigned |
| `--middle-names` | The org has middle names on: Contact, Lead and User have a `MiddleName` field |
| `--default-duplicate-rules` | Adds the duplicate rules a new org starts with (Account, Contact, Lead). Off by default |

An unknown flag is a usage error on the command line. In a `.napexrc` it is ignored.

A switch, of a command or of the project, is on when it is named. `=on` or `=true` says the same and `=off` or `=false` turns it off, on the command line and in a `.napexrc`; the command line wins. Any other value is a usage error. The value stands after `=` on the command line: `--allow-gaps off` turns it on and reads `off` as the next word.

---

## `run`

```
napex run <script.apex> [--seed <dir>] [project flags] [--json]
```

Runs a script as anonymous Apex. It prints each `System.debug` line with its line number and ends with the outcome. The script sees the org data from `--seed` (see [configuration](configuration.md#seed-data)).

## `test`

```
napex test <TestClass>[.method,method] [--coverage] [--lcov <file>] [--junit <file>] [--allow-gaps] [--seed <dir>] [project flags] [--verbose] [--json]
napex test <TestClass> <TestClass>... [--coverage] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [project flags] [--verbose] [--json]
napex test --covering <Class | file>... [--coverage] [--min-coverage <percent>] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [project flags] [--verbose] [--census] [--json]
napex test --all [--include-packages] [--coverage] [--min-coverage <percent>] [--lcov <file>] [--junit <file>] [--allow-gaps] [--jobs <n>] [project flags] [--verbose] [--census] [--json]
```

Runs one test class, chosen methods, several classes, the tests that name a class you changed, or all of them.

| Flag | Effect |
| --- | --- |
| `--covering` | The words are the classes and triggers you changed; runs the test classes that name them ([below](#--covering)) |
| `--all` | Every `@IsTest` class in the project's source folders |
| `--include-packages` | With `--all`, also runs test classes in the namespaced folders of `--source`, and coverage counts their classes |
| `--coverage` | Reports which lines the tests ran ([below](#--coverage)) |
| `--min-coverage <percent>` | Fails the run below this coverage; needs `--all` or `--covering` |
| `--lcov <file>` | Writes the coverage as an LCOV file |
| `--junit <file>` | Writes the results as a JUnit file ([below](#--junit)) |
| `--allow-gaps` | Gaps do not fail the run ([below](#--allow-gaps)). Also read from a `.napexrc` |
| `--jobs <n>` | Worker threads for several classes. Defaults to the number of CPU cores |
| `--seed <dir>` | CSV seed data for `SeeAllData=true` tests |
| `--verbose` | Prints every method and the full detail of each failure |
| `--census` | Runs each method past its Gaps and prints the ranked list of every Gap met (below) |

Each method runs in a fresh in-memory org: `@TestSetup` data in, everything rolled back afterwards. The user is set by the project flags above.

### `--covering`

For the red-green loop, between one test and the whole suite:

```sh
napex test InvoiceServiceTest.addsVat     # red, then green
napex test --covering InvoiceService      # did the change break a neighbour?
napex test --all                          # at the end
```

- It runs the test classes whose own source names the class, in code or in a string. For a trigger, it runs those that name the trigger's object.
- Give one or more names or file paths (`force-app/.../InvoiceService.cls`). Other metadata, such as a field or a flow, is a usage error: run `--all` after changing it.
- The selection is partial. A test that uses the class only through another class does not run, so finish with `--all`. It has nothing to do with Salesforce's code coverage, which is [`--coverage`](#--coverage).
- When no test class names any of them, it says so and exits with `1`. When only some have none, it names those, and the exit code is that of the tests that ran.
- A compile error is printed once, with the test classes it stops.
- `--json` adds `covering` (`units`, and `uncovered` for those no test names) next to `summary`.
- The decisions are in [ADR 0050](adr/0050-covering-runs-the-tests-that-name-a-class-and-there-is-no-watch-mode.md).

### `--coverage`

Line coverage, counted as the org counts it, without a deploy:

```sh
napex test --covering InvoiceService --coverage   # which lines of my change does no test run?
napex test --all --min-coverage 75                # will the project reach a deploy's minimum?
```

```
 coverage  82.4% of lines (1204 of 1461) in 64 classes and triggers
   0.0%   0/38  InvoiceJob      force-app/main/default/classes/InvoiceJob.cls
                uncovered 3-61
  45.1%  14/31  InvoiceService  force-app/main/default/classes/InvoiceService.cls
                uncovered 12-15, 22, 40-51
  ... 12 more with uncovered lines, 50 fully covered (--verbose lists all)
```

What it reports follows what was asked:

| Run | Reports |
| --- | --- |
| `--all` | Every class and trigger of the project's own source, also those no test reaches, and the total. The most uncovered lines come first |
| `--covering X` | The classes and triggers named, with their uncovered lines |
| `Foo_Test`, `Foo_Test.method`, several classes | The classes and triggers of the project's own source that the tests ran a line of, with no total |

- Test classes do not count. Namespaced folders of `--source` count only with `--include-packages`, or when `--covering` names them; a package's fakes never do.
- A percentage is rounded down, so 100.0% means every line. 75% is what a deploy to production needs.
- `--min-coverage <percent>` exits with `1` below the limit, also when every test passed, and says how many more lines to cover. With no lines to cover it says the limit was not checked, and the exit code is that of the tests.
- `--lcov <file>` writes what editors, Codecov, SonarQube and `genhtml` read, with paths from the project folder.
- `--min-coverage` and `--lcov` turn coverage on by themselves. None of the three is read from a `.napexrc`, and none goes with `--census`.
- A method that stopped at a Gap did not run its remaining lines, and neither did a test class that crashed or did not compile. The report says how many of each there were, because its number is then too low.
- A class that does not parse cannot be counted and is named in a warning. With `--min-coverage` it fails the run, and the verdict names it.
- `--json` adds `coverage` (`total` with `--all` and `--covering`, `stoppedAtGap` for the methods stopped at a Gap, `crashedOrNotCompiled` for the test classes, and `units` with the `uncovered` line numbers of each) next to `summary`, or next to `methods` for one class.
- What counts is in [ADR 0056](adr/0056-code-coverage-counts-the-lines-the-org-counts.md).

### `--junit`

A JUnit file is how a CI system shows test results. It is written next to the normal output, from the same run:

```sh
napex test --all --junit reports/junit.xml --lcov reports/lcov.info
```

| In the run | In the file |
| --- | --- |
| A test class | One `testsuite`, with one `testcase` per method. Times are in seconds |
| A failed assertion or uncaught exception | `failure` with the message and the Apex stack trace |
| A Gap | `error`, `not implemented: ...`; with [`--allow-gaps`](#--allow-gaps), `skipped` |
| A class that does not compile or parse, or that crashes the runner | One `error` for the class |

- It goes with every form of `test`, and the file is written also when tests fail. Missing folders in the path are created.
- A file that cannot be written fails the run.
- A run that cannot start, such as with no `sfdx-project.json`, a bad `--seed` or a bad value in a `.napexrc`, writes a report with one `error` that gives the reason, so a CI system never reads an older file. A command line that is wrong in itself may leave the file as it is.
- A class that is not there is an `error` for that class, with its name. The report holds no path of where Napex is installed.
- With `--json`, the note that the file was written goes to stderr, so stdout stays JSON.
- It is not read from a `.napexrc`, and it does not go with `--census` (exit `2`).

### `--allow-gaps`

A test that met a Gap did not pass, so by default it fails the run: a green run means every test passed. A team that would rather not be blocked by what Napex cannot run yet allows Gaps:

```sh
napex test --all --allow-gaps
```

- A run whose only problems are Gaps exits `0`. A failed test, a class that does not compile or that crashes the runner, and a missed `--min-coverage` still exit `1`. A method stopped at a Gap did not run its remaining lines, so a Gap can still be why the minimum is missed.
- It changes the exit code and the JUnit outcome, never the counts: the number of Gaps is printed with it and without it.
- To make it the project's choice, put `--allow-gaps` on a line of its own in the project's [`.napexrc`](configuration.md#napexrc).

### `--census`

A run stops a method at its first Gap, so fixing it only moves the stop. `--census` goes on instead: where a statement, an expression, a field initializer, a save phase, a flow element or a flow batch meets a Gap, it records the Gap and carries on with a neutral value (false, 0, an empty string or collection, otherwise null), an unread org setting as off, and a skipped statement or phase as done. After the usual summary it prints the Gaps ranked by the methods that met them, with the methods each one blocks alone (what fixing only that Gap lets through).

```
 gap census  52 of 2376 methods ran past a Gap; a method that did is never a pass

 platform Gaps 22, methods blocked / methods it alone blocks
     9     7  Test.testInstall(STG_InstallScript, Version, Boolean)  STG_InstallScript_TEST.cls:372
     7     7  type Database.LeadConvert  CON_Preferred_Email_TEST.cls:2256
     3     1  System.FeatureManagement.checkPackageDateValue(String)  UTIL_FeatureManagement.cls:72
   ...

 missing project data 0, methods blocked / methods it alone blocks
   none
```

- It is a report, not a verdict. A method that ran past a Gap went on with assumed values, so it is counted as not implemented whatever it ended in, and the exit code is the one the same run without `--census` would give.
- A Gap that names data the project did not give the run (the schema, the source, an org setting that was not read) is listed apart, as missing project data. Classes that did not compile are listed apart too, with the problem that stopped them.
- `--json` adds a `census` object (`methods`, `blocked`, `gaps`, `projectData`, `compileErrors`) next to `summary`, and each method of `classes` carries its own `census` hits: the Gap, where it was met, how the run went on, and how often.
- A census of one class (`napex test Name --census`) is a run of several, so it prints the class lines first.
- The decisions are in [ADR 0039](adr/0039-the-gap-census-is-a-report-not-a-verdict.md).

## `preview`

```
napex preview [component] [--seed <dir>] [--port <n>] [--record-id <id>] [--prop <name>=<value>]... [--width <px>] [--host page|modal] [--slds 1|2] [project flags] [--json]
```

Serves every Lightning web component of the project's source folders to a browser on this machine, running its Apex over the seed data. It prints the URL, of the component in the stated state when one is named, and keeps running until Ctrl-C, printing each call, toast, console error and Gap as it happens. [Component preview](preview.md) describes what the page does.

| Flag | Effect |
| --- | --- |
| `--seed <dir>` | The org's records, as for [`run`](#run). Also read from a `.napexrc` |
| `--port <n>` | The port, on `127.0.0.1` only. Default: `3377`, or any free one when that is taken |
| `--record-id <id>` | The component's `recordId`. `objectApiName` follows from the seed record of that Id |
| `--prop <name>=<value>` | An `@api` property, repeatable. Read as the property's type; one with no type gets `true`, `false`, `null`, numbers and JSON as such. A name the component does not have is warned of |
| `--width <px>` | The width of the component area |
| `--host page\|modal` | What the component stands in: a page, or a quick action's modal. Default: `modal` for a component only a record action shows, else `page` |
| `--slds 1\|2` | The design system version. Default: `1`. `2` needs `@salesforce-ux/design-system-2` installed, and is warned of without it |
| `--json` | One JSON object per line: first `{"type":"ready","url",...,"warnings","problems"}`, then each log entry |

With a component named, what is wrong with it, the components it loads and the Apex it imports is printed with the URL. If a preview of the project already runs, the command prints the URL on it, those problems and the recent log, and exits. That preview keeps the seed, project flags and port it was started with, and the command says when yours differ.

## `gaps`

```
napex gaps [TestClass] [--all] [project flags] [--json]
```

Lists what Napex does not support yet in the classes the test class can reach, or in the whole project without one. Nothing runs. It finds unsupported syntax and missing members: the methods, properties, constructors and classes of the platform that the source uses and Napex lacks.

```
 missing members, test classes that use the code directly / can reach it / places
 ◆    33   366     3  String.removeEndIgnoreCase  fflib_SObjectDescribe.cls:105
 ◆    10   366     3  Math.roundToLong            PMT_PaymentWizard_CTRL.cls:767
```

- Missing members are ranked by the test classes whose own source uses the member or names a class that does, then by those that can reach it at all. `0` in the second column is code no test waits on.
- The last line counts the uses on a type the checker cannot tell. A member may be missing there too.
- Gaps that depend on a value show only in a run: use [`test --census`](#--census) for those, after the missing members are built.
- `--all` lists every gap instead of the first 15 of each kind. `--json` gives `gaps`, `missing` and `nativeUses`.
- It exits with `1` when it finds a gap or a parse error. The decisions are in [ADR 0049](adr/0049-missing-native-members-are-found-by-the-checker-and-reported-by-gaps.md).

## `check`

```
napex check [--references] [--package-xml <file>] [--fetch-missing[=<folder>] [--recursive] [--target-org <org>]] [project flags] [--verbose] [--json]
```

Type checks every class and trigger in the project and prints the compile errors as `file:line:col  message`, then lists the metadata the source uses and cannot find: objects, fields, classes, labels, custom permissions, flows, picklist values, record types, profiles and permission sets. Fields are found where Apex and SOQL reach them: on a variable (also a list element, `list[0].Tier__c`), through relationships (`a.Parent__r.Tier__c`, `SELECT Parent__r.Tier__c`), in `new Account(Tier__c = ..)`, and a missing lookup behind `Other__r.Name`. Record types are found in `getRecordTypeInfosByDeveloperName().get('X')`, `RecordType.DeveloperName = 'X'` and `FROM RecordType WHERE DeveloperName = 'X' AND SobjectType = 'Obj'`; profiles and permission sets in SOQL conditions on their `Name` (`FROM Profile WHERE Name = 'X'`, `Profile.Name = 'X'`). A flow a flow starts as a subflow is found too, and so is what a roll-up summary field of source reads and lacks: its child object, or the child's lookup, summarized and filter fields. Names built at run time (`get(someVariable)`) are not.

Each item is named as a retrieve knows it, so a custom field of `Task` or `Event` is listed as `Activity.Name__c`. A name no retrieve knows is not listed: a missing `Tasks` or `LastActivityDate` of a custom object whose definition source does not hold lists the object, and a missing child relationship (`parent.Kids__r.size()`) or `RecordTypeId` stays a compile error. A missing record type named in the source covers `RecordTypeId`.

Under the list, `hint:` lines say what may be absent too and cannot be named: a duplicate rule for an object that has a matching rule and no duplicate rule in source, and a record type where code reaches `RecordTypeId` without naming one. A hint never changes the exit code; `--json` gives them as `hints`. It shows the first 20 errors, or all of them with `--verbose`. The checker reports only errors it is certain the org would report ([ADR 0006](adr/0006-the-type-checker-reports-only-what-it-is-sure-of.md)). It exits `0` when clean, `1` on compile errors and `3` when metadata is missing.

| Flag | Effect |
| --- | --- |
| `--references` | Under each missing item, the files that use it |
| `--package-xml <file>` | Writes a `package.xml` of the missing items, for `sf project retrieve start --manifest`. When nothing is missing, a file of an earlier run is removed (the output says so), so the manifest never lists what is no longer missing |
| `--fetch-missing[=<folder>]` | Retrieves the missing items from an org into `<folder>` (give it with `=`; the word after the flag is never the folder, and `check` takes no words), by default the default package directory in `sfdx-project.json`, then checks again. Never overwrites an existing file, except an object file with no settings (`<CustomObject/>`), which the object's retrieved definition replaces; new labels are merged into the project's labels file. This is the one flag that writes source |
| `--recursive` | With `--fetch-missing`, repeats until nothing is missing or nothing new comes |
| `--target-org <org>` | With `--fetch-missing`, the org to retrieve from. Defaults to the Salesforce CLI's default org |

`check` itself never reads an org: the missing list comes from your source and the standard schema. See [ADR 0029](adr/0029-source-first-the-standard-schema-plus-source-no-org-mirror.md).

## `package add`

```
napex package add <Namespace> --target-org <org-alias> --output <file>
```

Reads a managed package's global signatures from an org where it is installed and writes them to `<file>`. Load the file with `--package <file>`, usually in `.napexrc`: every method of the package then returns `null`. Run it again after the package is upgraded. Details: [managed packages](managed-packages.md).

## `fake`

```
napex fake <Namespace.Class> [method,method...] --package <file> --fakes <dir> [--force]
```

Writes `<dir>/<Namespace>/<Class>.cls` with the package's exact signatures, ready for you to fill in. Without a method list it writes every method and constructor. It won't overwrite an existing fake without `--force`. `--package` and `--fakes` can come from `.napexrc`.

## `cache clear`

```
napex cache clear
```

Empties the cache of the project around the working folder: parsed files and test times. See [caches](configuration.md#caches).

## `docs`

```
napex docs build [--refresh] [--json]
napex docs <Class[.member] | topic> [--text] [--json]
```

`docs build` downloads six of Salesforce's guides as PDFs, converts them and writes the index to `~/.cache/napex/docs/`. Run it once per machine, and with `--refresh` when a new release is out. It needs `pdftohtml` (`brew install poppler`).

`docs <name>` prints the signature, the description and the page, and says `not documented` where the guide has nothing on exceptions or null. `String.abbreviate`, `System.String.valueOf(Integer)`, `Database.SaveResult`, `WorkflowRule` and `order of execution` all work. A name that is no class, member or topic is searched for in the text; `--text` searches the text right away. Exits with `1` when the guides do not mention it.

## `conformance`

```
napex conformance check [filter] [--verbose] [--json]
napex conformance record --target-org <scratch-org-alias> [filter]
```

`check` runs the conformance cases locally and compares each with its recording. `record` runs them in a scratch org and saves the outcomes. It refuses any org that is not a scratch org. `filter` matches case paths, such as `soql` or `strings/012`. Details: [conformance](conformance.md).
