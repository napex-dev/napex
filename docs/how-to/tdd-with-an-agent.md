# TDD with an agent

An agent works best when it can check itself. Napex runs one test in well under a second, so your agent can write a failing test, make it pass and move on, with no deploy in between.

## Tell your agent

Put this in your project's `AGENTS.md` or `CLAUDE.md`:

```markdown
## Apex tests

Work test first. Run Apex locally with Napex, never by deploying.

1. Write one failing test and run it: `napex test MyClassTest.myMethod --json`
2. Write the least code that makes it pass, and run it again.
3. Run the neighbours: `napex test --covering MyClass --json`
4. Before you finish, run everything: `napex test --all --json`

`not implemented` means Napex lacks a feature, not that the code is wrong.
Do not change the code to avoid it: report it.
Docs: https://napex.dev/llms.txt
```

## The loop

**Red.** The new test fails, with the message and stack trace the org would give:

```console
$ napex test InvoiceServiceTest.roundsToCents

 ✗ roundsToCents  2 ms
     System.AssertException: Assertion Failed: Expected: 10.02, Actual: 10.01
     Class.InvoiceServiceTest.roundsToCents: line 10, column 1
```

**Green.** After the fix, the same command passes.

**Refactor.** [`--covering`](../reference/cli/test.md#--covering) runs the tests that name the class, to catch a neighbour that broke.

## Read the results as data

[`--json`](../reference/cli/test.md#--json) gives each method in `classes[].methods` an `outcome` (`Pass`, `Fail`), a `message` and a `stackTrace`. The [exit code](../reference/cli/index.md#exit-codes) is `0` only when every test passed.

## Before you release

Run the tests in an org once. Napex checks your code against behaviour recorded in a real org, but [it is not one](../explanation/how-napex-works.md#what-a-pass-means).
