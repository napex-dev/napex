<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
  <img src="docs/assets/logo.svg" alt="Napex" width="320">
</picture>

<h3>Run Apex and its tests locally, in milliseconds, against an in-memory copy of your org.</h3>

<p>
  <img alt="Status: pre-alpha" src="https://img.shields.io/badge/status-pre--alpha-77786F?style=flat-square">
  <img alt="Conformance: 1639 of 1649 cases" src="https://img.shields.io/badge/conformance-1639%20%2F%201649-25744A?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-14150F?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/node-%E2%89%A524-14150F?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-77786F?style=flat-square">
</p>

<p>
  <a href="docs/getting-started.md"><b>Getting started</b></a> ·
  <a href="docs/cli.md"><b>CLI reference</b></a> ·
  <a href="docs/ci.md"><b>CI</b></a> ·
  <a href="docs/architecture.md"><b>Architecture</b></a> ·
  <a href="docs/conformance.md"><b>Conformance</b></a> ·
  <a href="docs/coverage.md"><b>Coverage</b></a> ·
  <a href="CONTRIBUTING.md"><b>Contributing</b></a>
</p>

</div>

---

Every Apex test run needs a deploy first, so one edit-and-test cycle takes minutes. **Napex** removes the deploy. It parses, type checks and interprets Apex in Node.js, against the **standard schema** that ships with Napex and your project's source. SOQL, DML, triggers, async jobs and governor limits all run in memory. Each test method gets a clean database.

It is built for **red-green loops**, for developers and for coding agents alike. Edit a class, run its test, read the failing line, fix it, run it again. Nothing is deployed and nothing needs cleaning up.

```console
$ napex test InvoiceServiceTest

 test  InvoiceServiceTest  3 methods

 ✓ addsVat  2 ms
 ✓ emptyInvoiceIsZero  <1 ms
 ✗ roundsToCents  <1 ms
     System.AssertException: Assertion Failed: Expected: 10.02, Actual: 10.01
     Class.InvoiceServiceTest.roundsToCents: line 13, column 1

 2 pass · 1 fail · 0 not implemented  43 ms
```

## Highlights

|  |  |
| --- | --- |
| ⚡ **Fast feedback** | A test class runs in tens of milliseconds. `napex test --all` spreads classes over worker threads. |
| 🗄️ **No org, no setup** | Run it from your sfdx project. The schema is the standard schema that ships with Napex plus your source: objects, fields, picklists, record types and custom metadata. Org settings are flags. Nothing is read from an org and no record data is copied. |
| 🧪 **A real test runner** | `@IsTest`, `@TestSetup`, `Test.startTest`/`stopTest`, async jobs at `stopTest`, `HttpCalloutMock`, triggers in save order, rollback after every method. |
| 🔎 **SOQL and DML in memory** | Relationships, subqueries, binds, aggregates, formula fields, savepoints. Row and error behaviour match the org's. |
| 📦 **Managed packages** | Hidden package code runs as stubs built from the package's global signatures. Write a fake in plain Apex where you need real behaviour. |
| 🤖 **Agent-first output** | Short, structured output. `--json` on every command. Unsupported Apex stops with `not implemented: <feature>` instead of a guess. |

## Quick start

You need [Node.js](https://nodejs.org/) 24 or newer. Install the package [`@napex/cli`](https://www.npmjs.com/package/@napex/cli), which gives you the `napex` command:

```sh
npm install -g @napex/cli
```

To try it without installing, run `npx @napex/cli test AccountServiceTest`. So that a whole team gets the same results, add it to your project as a dev dependency at a fixed version and run it with `npx napex`:

```sh
npm install --save-dev --save-exact @napex/cli
```

To work on Napex itself, clone it: [Contributing](CONTRIBUTING.md).

Then, from anywhere inside your Salesforce project (the folder tree with `sfdx-project.json`). No org and no config file are needed:

```sh
napex test AccountServiceTest                    # run one test class
napex test AccountServiceTest.createsContact     # ...or one method
napex test --covering AccountService             # the test classes that name a class you changed
napex test --covering AccountService --coverage  # ...and the lines of it they do not run
napex test --all --jobs 8                        # every test class, in parallel
napex test --all --min-coverage 75               # ...and fail below a deploy's code coverage
napex check                                      # compile errors, and the metadata your source uses but does not have
napex gaps AccountServiceTest                    # what a test would hit that isn't built yet
```

Org settings and the running user are flags, on the command line or one per line in a `.napexrc`:

```sh
napex test --all --person-accounts --locale da_DK --timezone Europe/Copenhagen
napex check --fetch-missing --target-org my-sandbox   # retrieve what `check` found missing into source (the one place an org is read)
```

Run a script, the way you'd use anonymous Apex:

```console
$ napex run hello.apex
▸ hello.apex
   5 │ {bar=1, sand=1, sea=1, the=3}
 ✓ completed  43 ms
```

The [getting started guide](docs/getting-started.md) covers `.napexrc`, org settings, seed data and managed packages.

## How it works

```mermaid
flowchart LR
    src["Apex source<br/><sub>classes · triggers</sub>"] --> parser["Parser<br/><sub>apex-parser → AST</sub>"]
    parser --> checker["Type checker<br/><sub>compile errors it is sure of</sub>"]
    checker --> interp["Interpreter"]
    schema[("Project schema<br/><sub>standard schema + your source</sub>")] --> checker
    schema --> store
    stdlib["Standard library<br/><sub>native classes as plugins</sub>"] --> interp
    interp <--> store[("In-memory org<br/><sub>SOQL · DML · triggers</sub>")]
    interp --> out["Test results<br/><sub>human or --json</sub>"]
```

- **Parser.** [`apex-parser`](https://github.com/apex-dev-tools/apex-parser) produces the syntax tree. Classes are parsed only when code reaches them, and parsed files are cached on disk.
- **Type checker.** Reports only the compile errors it is certain the org would report too. A type is unknown when it is neither a platform type nor in your source.
- **Interpreter.** Walks the tree. Exceptions, collections, SObjects and limits behave as they do in the org.
- **Standard library.** `System`, `Database`, `JSON`, `Schema`, `Http`, `Crypto` and the other native classes are plugins, written against the same public plugin API that third-party plugins use.

[Architecture](docs/architecture.md) covers the packages, and the [decision records](docs/adr/) explain why each piece works the way it does.

## The org is the oracle

Napex never guesses how Apex behaves. Every behaviour is pinned by a **conformance case**: a small anonymous Apex script, run in a real scratch org, with the outcome recorded. That outcome covers compile errors, debug lines and the uncaught exception, and it must match locally byte for byte.

```console
$ napex conformance check
 ...
 1,639 pass · 5 fail · 5 not implemented  8.9 s
```

Apex that is not built yet fails loudly with `not implemented: <feature>` and the file and line. That message is the backlog. Some declarative automation is still [skipped without a message](docs/coverage.md#not-built). `napex gaps` lists the missing syntax and platform members a test class can reach before you run it, and `napex test --census` the gaps that only a run meets.

## Coverage

Two numbers say how useful Napex is today. **Conformance** counts the recorded org behaviours Napex matches exactly. **Public codebases** runs the suites of open-source projects such as NPSP, EDA and Nebula Logger.

<!-- coverage:summary -->
| Measure | Now | Since |
| --- | --- | --- |
| Conformance cases that match the org | **1,639 of 1,649** (99.4%) | 324 cases on 2026-12-18 |
| 8 public codebases: test methods that pass locally | **8,686 of 9,570** (90.8%) | |
<!-- /coverage:summary -->

[Coverage](docs/coverage.md) has the trend over time, the score per codebase and per area, and what is not built.

## Status

Napex runs the test suites of large open-source projects today. It does not cover all of Apex yet, and it is not meant to replace an org.

| Area | State |
| --- | --- |
| Core language: classes, interfaces, generics, exceptions, statics, inner classes | ✅ |
| SOQL: relationships, subqueries, aggregates, binds, formula fields | ✅ |
| DML, savepoints, triggers in save order, `Database` methods | ✅ |
| Async: `@future`, Queueable, Batchable, Schedulable at `Test.stopTest` | ✅ |
| Validation rules, required and unique fields, roll-up summaries | ✅ |
| `System.runAs`, record sharing, object and field permissions, user mode | ✅ [What is checked, and what is a gap](docs/security.md) |
| Record-triggered and autolaunched flows | 🟡 The common elements; an unbuilt one stops with `not implemented` |
| Workflow rules and duplicate rules | 🟡 Field updates, tasks and exact matching; no outbound messages or fuzzy matching |
| Describes, JSON, HTTP callout mocks, email, custom metadata, Platform Cache, platform events | 🟡 Most of the API |
| Approval processes | ⬜ Stops with `not implemented` |
| Assignment, auto-response and escalation rules, Process Builder | ⬜ Skipped **without a message** |
| Live preview of Lightning web components over seed data | 🟡 [Real Apex, hot reload and the log](docs/preview.md); [mocked calls, record adapters and record forms are not built](docs/adr/0051-a-component-is-previewed-live-over-the-seed-data-with-each-call-real-or-mocked.md) |

[Coverage](docs/coverage.md#not-built) lists what is not built.

## Documentation

| Guide | What's in it |
| --- | --- |
| [Getting started](docs/getting-started.md) | Install, run your first test, `.napexrc`, `check` |
| [CLI reference](docs/cli.md) | Every command and flag |
| [CI](docs/ci.md) | JUnit and LCOV files, Gaps, a smaller install |
| [Component preview](docs/preview.md) | Lightning web components live in a browser, over your seed data |
| [Configuration](docs/configuration.md) | `.napexrc`, the standard schema, org settings, seed data, caches |
| [Security](docs/security.md) | Record sharing, CRUD and field-level security in a test run, and how to test them |
| [Managed packages](docs/managed-packages.md) | Stubs, signatures and fakes |
| [Conformance](docs/conformance.md) | How behaviour is recorded and checked |
| [Coverage](docs/coverage.md) | How much matches the org today, the trend, and what's next |
| [Architecture](docs/architecture.md) | Packages, pipeline and plugin API |
| [Decision records](docs/adr/) | Why things are the way they are |
| [Glossary](GLOSSARY.md) | The project's vocabulary |

## Contributing

Each missing method is a small, self-contained piece of work: record a conformance case in a scratch org, then make it pass. [CONTRIBUTING.md](CONTRIBUTING.md) walks through the loop and shows where code goes.

## License

Licensed under [Apache-2.0](LICENSE). [`packages/formula`](packages/formula/VENDORED.md) is a vendored copy of `sf-formula-parser` under its own MIT license.

<sub>Salesforce and Apex are trademarks of Salesforce, Inc. Napex is an independent project, not affiliated with or endorsed by Salesforce. It is a development and testing tool, built from public documentation and observed behaviour.</sub>
