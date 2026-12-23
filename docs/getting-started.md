# Getting started

This guide takes you from installing Napex to a test class running locally. It needs no org and no config file.

## Prerequisites

- **Node.js 24** or newer.
- A Salesforce project with an `sfdx-project.json`.
- The **Salesforce CLI** (`sf`), logged in to an org, only for the two commands that read an org: `napex check --fetch-missing` and `napex package add`. A sandbox is enough: Napex only reads.

## Supported systems

macOS, Linux and Windows, on Node.js 24 or newer. Every pull request runs typecheck, the tests and conformance on Linux and on Windows, and installs the packed package on Windows. macOS is where Napex is developed.

- Relative paths are printed with `/` on Windows too, in the output, in `--json` and in the LCOV file, so a script reads the same everywhere. Full paths are written as the system writes them.
- Source with LF and with CRLF line endings gives the same lines and columns.
- The `napex docs` commands need `pdftohtml` from [poppler](https://poppler.freedesktop.org/) on your PATH, on every system.

## 1. Install

The npm package is [`napex`](https://www.npmjs.com/package/napex) and the command it gives you is `napex`:

```sh
npm install -g napex
napex   # prints the usage
```

To try it without installing, use `npx`, which downloads the package and runs its command:

```sh
npx napex test AccountServiceTest
```

For a team, add it to the project as a dev dependency at a fixed version. Everyone who runs `npm ci` then gets the same Napex, and so the same results:

```sh
npm install --save-dev --save-exact napex
npx napex test --all
```

`--save-exact` writes the version without `^`. While the version is `0.x`, a release may change behaviour, so update on purpose.

Write `npx napex`, not `npx napex`: outside a project that has Napex installed, the latter fetches an unrelated package of that name. That package also installs a `napex` command, so a global install of both clashes. The rest of the documentation writes `napex`; with a dev dependency, put `npx napex` in its place.

To work on Napex itself, clone the repository instead: [Contributing](../CONTRIBUTING.md). For a CI runner, see [CI](ci.md).

## 2. Try a script

From inside your Salesforce project, write a script and run it, the way you'd use anonymous Apex:

```apex
// hello.apex
Map<String, Integer> counts = new Map<String, Integer>();
for (String w : 'the sand the bar the sea'.split(' ')) {
  counts.put(w, counts.containsKey(w) ? counts.get(w) + 1 : 1);
}
System.debug(counts);
```

```console
$ napex run hello.apex
▸ hello.apex
   5 │ {bar=1, sand=1, sea=1, the=3}
 ✓ completed  43 ms
```

## 3. Run your tests

From anywhere inside your Salesforce project:

```sh
napex test AccountServiceTest
napex test AccountServiceTest.createsContact,updatesOwner
napex test --all
```

Napex finds `sfdx-project.json` by walking up from the working folder and reads every `packageDirectories` path as source. The schema of the run is the **standard schema** that ships with Napex (every standard object and field, for the project's `sourceApiVersion`) with your source objects, fields, picklists, record types and custom metadata on top. Nothing is read from an org, and nothing is written into your project.

Every test method runs in a fresh in-memory org, seeded by `@TestSetup`, and is rolled back afterwards. Async work queued during the test runs at `Test.stopTest()`, as it does in the org.

A result is one of three outcomes:

| Mark | Meaning |
| --- | --- |
| `✓` pass | The method ran to the end. |
| `✗` fail | An assertion or an uncaught exception, with the Apex stack trace. |
| `not implemented` | The method reached a feature Napex doesn't have yet. The message names it. |

To see which lines no test runs, and whether the project reaches the 75% a deploy needs, add `--coverage`:

```sh
napex test --covering AccountService --coverage   # the uncovered lines of one class
napex test --all --coverage                       # every class and trigger, and the total
```

The lines are counted as the org counts them; [`--coverage`](cli.md#--coverage) has the rest.

## 4. Check the project

```sh
napex check
```

This reports the compile errors a deploy would report (unknown types, missing fields, wrong argument types), and the **missing metadata**: objects, fields, classes, labels, custom permissions, flows and picklist values that your source uses and neither your source nor the standard schema has. The org has them; your source folder does not. It reports only what it is sure of, so a clean result is not a guarantee, but every error it reports is real.

It exits `0` when clean, `1` on compile errors and `3` when metadata is missing.

To bring the missing metadata into source, from an org that has it:

```sh
napex check --fetch-missing --target-org my-sandbox
```

That retrieves it into the default package directory (or a folder you name with `--fetch-missing=<folder>`) and checks again. It never overwrites a file you have. Add `--recursive` to repeat until nothing new comes. To retrieve it yourself, `napex check --package-xml missing.xml` writes a `package.xml` of the missing items.

## 5. Tell Napex about your org

The standard schema is that of a fresh scratch org. Where your org differs, say so with flags:

```sh
napex test --all --person-accounts --locale da_DK --timezone Europe/Copenhagen
```

Flags you give on every run go in a `.napexrc` at the project root, one per line:

```
# .napexrc
--person-accounts
--enhanced-email=off
--locale da_DK
--timezone Europe/Copenhagen
```

[Configuration](configuration.md) lists every flag and where `.napexrc` files are read from.

## 6. Find the gaps before you run

```sh
napex gaps AccountServiceTest
```

This lists the unsupported syntax and the missing platform methods, properties and classes the test class can reach, without running it. Without a class name it scans the whole project. Gaps that depend on a value show only in a run: `napex test --all --census` lists those.

## Next steps

- [CLI reference](cli.md): every command and flag.
- [CI](ci.md): run the tests on every pull request and keep the report files.
- [Configuration](configuration.md): `.napexrc`, org settings, the running user, seed data for `SeeAllData=true` tests, caches.
- [Managed packages](managed-packages.md): make a package do what your test expects.
- Add `--json` to any command when a script or an agent reads the output.
