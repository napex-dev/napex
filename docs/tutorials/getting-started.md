# Getting started

Install Napex and run your first test. You need [Node.js 24](https://nodejs.org) and a Salesforce project. No org.

## 1. Install

```sh
npm install -g @napex/cli
```

It runs on macOS, Linux and Windows.

## 2. Run a test

From inside your project, with the name of one of your test classes:

```sh
napex test AccountServiceTest
```

Each method gets one of three results:

| Result | Meaning |
| --- | --- |
| `✓` | It passed |
| `✗` | It failed. You get the org's message and stack trace |
| `not implemented` | Napex cannot run this yet. The message names the feature |

## 3. Add what is missing

Does your code use something that exists only in the org? This lists it:

```sh
napex check
```

This retrieves it into your project, with the Salesforce CLI:

```sh
napex check --fetch-missing --target-org my-sandbox
```

## 4. Describe your org

Napex assumes a new scratch org. Put what differs in a `.napexrc` next to `sfdx-project.json`:

```
--person-accounts
--locale da_DK
--timezone Europe/Copenhagen
```

[Configuration](../reference/configuration.md#project-flags) has every flag.

## 5. Run everything

```sh
napex test --all
```

## For a team

Add Napex to the project, so everyone gets the same version:

```sh
npm install --save-dev --save-exact @napex/cli
npx napex test --all
```

## Next steps

- [TDD with an agent](../how-to/tdd-with-an-agent.md)
- [Run tests in CI](../how-to/run-in-ci.md)
- [Preview a component](../how-to/preview-a-component.md)
- [Every command](../reference/cli/index.md)
