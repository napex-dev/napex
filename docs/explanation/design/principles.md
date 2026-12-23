# Principles

## Scratch orgs are the oracle

Every runtime behaviour is checked against a recording from a real scratch org, never guessed. Recording runs anonymous Apex, so the recorder refuses any org that is not a scratch org. The oracle is a set of scratch orgs, one per [org variant](../../reference/glossary.md), because features such as Person Accounts cannot be switched off once on.

## Platform behaviour is modelled or a Gap, never stubbed

A native class does what the org does, or it stops with `not implemented`. A runtime that quietly returns null for `EventBus.publish` gives tests that pass locally and fail in the org. A save check that cannot run stops the save, because a skipped check is a false pass. Only managed packages are stubs: their behaviour is the user's to fake.

The one exception is `Blob.toPdf` of markup beyond plain text, whose file has the text without the org's layout and [says so in the file](language.md#blobtopdf-is-the-orgs-file-for-plain-text-and-marked-where-it-is-not).

## Who decides an open question

In this order:

1. A recording that exists. It wins over every other source, also when the org's behaviour looks wrong.
2. Salesforce's documentation, where it states the behaviour (`napex docs`).
3. A new recording, for what the documentation leaves open.
4. Judgment, for what neither can show: pick what makes real suites behave as they do in an org.

Behaviour from the documentation or from judgment names its source in the code, so a later recording can replace it. Whoever meets a question, agent or person, decides it by this order and writes the decision on the issue. `ready-for-human` is for work that needs a login, a purchase or a private org.

The yardsticks are whole suites: Nebula Logger, SOQL Lib and DML Lib should pass locally wherever they pass in an org.

## Documented outcomes

A script case that the documentation settles in full may have a `<name>.documented.json` instead of a recording. The check marks it `from the docs, not recorded`. It is a file of its own kind so that it is never taken for a recording, and recording the case deletes it. Error messages, exception types, null handling and ordering are rarely documented: record those.

## The docs index

`napex docs build` downloads six of Salesforce's guides, converts them to Markdown and indexes every class, member and heading. Lookup is by name and then by words. `not documented` is an answer: it says what to record. The index lives in the user cache, shared by every worktree, and is never committed, because the guides are Salesforce's copyright.

## Machine values report 0

`Limits.getCpuTime()` and `Limits.getHeapSize()` return `0`. Only the org's hardware counts them, and a measured or estimated number would look like the org's without being it. `0` keeps the promises the org makes: never negative, never above the limit, never decreasing. A test that expects a CPU or heap budget to be exceeded therefore fails. The wall clock is not a machine value.

## The recorder calls the org directly

`conformance record` asks `sf` for the address and token once, then calls the org's APIs itself, because each start of `sf` costs seconds. It deploys classes only when the org holds other ones, and asks the org rather than a note on disk, since several people share the scratch orgs. The token stays in the process. Cases are recorded one at a time: they commit records and rely on the clean-up after them.

Changing the recorder's debug level changes every recording.

## Evidence from outside the recorder

Sending from an org-wide email address rests on one real send in a sandbox: it succeeds and counts as one email invocation. A unit test in `packages/runtime/test/email.test.ts` pins it. An org-wide address together with `setSenderDisplayName` is a Gap.

## Private code stays out

No class, name, figure or fake from a private org enters the repository. What comes of a run on private code stays in the gitignored `private/` folder. Conformance cases use made-up `Sb_` objects.
