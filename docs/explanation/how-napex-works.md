# How Napex works

Napex is an interpreter for Apex, with an in-memory org behind it. It reads the source in your project, and your code stays on your machine.

## What happens in a run

1. **Read.** Napex opens `sfdx-project.json`, finds your classes and builds the org's schema from the standard objects it ships with plus your own metadata.
2. **Check.** The code is parsed and type checked. Errors you would get from a deploy are reported here.
3. **Run.** Each test method gets an empty database of its own. SOQL, DML, triggers, flows and sharing act on that database, in the order a real org uses.
4. **Report.** You get a pass, a failure with the org's message and stack trace, or `not implemented` with the feature that is missing.

Parsed files are kept on disk, so a second run only reads what changed. Test classes run in parallel.

## Checked against a real org

Salesforce's behaviour is recorded, not guessed. A script runs in a real scratch org, its outcome is saved, and Napex has to produce the same one: every debug line, every error message. Each change to Napex is checked against all the recordings.

[Compatibility](../reference/compatibility.md) has the results.

## What a pass means

A pass means your code did what the test expects, on behaviour Napex has built. It is not a deploy: run your tests in an org before you release. When Napex meets something it has not built, it stops that test and names the feature. [`napex gaps`](../reference/cli/gaps.md) lists them for a whole project.
