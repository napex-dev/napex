# Principles

## Scratch orgs are the oracle

Every runtime behaviour is checked against a recording from a real scratch org, never guessed. Recording runs anonymous Apex, so the recorder refuses any org that is not a scratch org. The oracle is a set of scratch orgs, one per [org variant](../../reference/glossary.md), because features such as Person Accounts cannot be switched off once on.

## Platform behaviour is modelled or a Gap, never stubbed

A native class does what the org does, or it stops with `not implemented`. A runtime that quietly returns null for `EventBus.publish` gives tests that pass locally and fail in the org. A save check that cannot run stops the save, because a skipped check is a false pass. Only managed packages are stubs: their behaviour is the user's to fake.

The one exception is `Blob.toPdf` of markup beyond plain text, whose file has the text without the org's layout and [says so in the file](language.md#blobtopdf-is-the-orgs-file-for-plain-text-and-marked-where-it-is-not).

## Recording or Gap

New behaviour has a recording, or it stops with a Gap. An agent or person who does not know what the org does records it, or raises the Gap. Documentation tells what to record and is not evidence: not for a value, an exception type, a message, null or an order. Neither is memory, or a judgment of what the org would likely do. A recording wins over every other source, also when the org's behaviour looks wrong, or when an issue or a design page says otherwise.

An answer that no recording backs is a guess, even where the documentation states it: one found later is recorded or becomes a Gap in the change that finds it.

The cost is accepted: a test or a whole suite may stop on a Gap where it passed before. A pass that rests on a guess says nothing about the org. Rejected: letting the documentation settle behaviour with its source named, and letting judgment pick what makes real suites pass.

The preview follows the rule for data and outcomes: values, errors, statuses, access refusals and saves. An error message the org returns to a component is data. Its appearance is exempt: the wording of the interface, icons, layout and timing.

The exceptions that stand are behaviour that says it is not the org's, or is no behaviour of the org: [CPU time](#cpu-time-reports-0), the [approximated heap](#the-heap-is-approximated), managed packages as stubs, what a user [leaves out](saves.md#what-a-user-leaves-out-is-marked) by name, and the [marked PDF](language.md#blobtopdf-is-the-orgs-file-for-plain-text-and-marked-where-it-is-not).

Open questions of design, which no org behaviour answers, are decided by whoever meets them and written on the issue. `ready-for-human` is for work that needs a login, a purchase or a private org.

The yardsticks are whole suites: Nebula Logger, SOQL Lib and DML Lib should pass locally wherever they pass in an org.

## The docs index

`napex docs build` downloads six of Salesforce's guides, converts them to Markdown and indexes every class, member and heading. Lookup is by name and then by words. It is a way to find what to record: what a page states, and what it leaves out, both go into cases. The index lives in the user cache, shared by every worktree, and is never committed, because the guides are Salesforce's copyright.

## CPU time reports 0

`Limits.getCpuTime()` returns `0`. Only the org's hardware counts it, and a measured or estimated number would look like the org's without being it. `0` keeps the promises the org makes: never negative, never above the limit, never decreasing. A test that expects a CPU budget to be exceeded therefore fails, and one that loops until the value grows would never end: after 100,000 reads in a run it stops with a Gap. The wall clock is not a machine value.

## The heap is approximated

The heap is an **Approximated limit**, a named exception to "Recording or Gap". Its sizes were measured in an org and are close, not equal, so every message that shows one says `approximate`. It is there to catch a test that holds far too much, and to let code that guards its memory run that path. A type nobody measured counts a rough size and is no Gap. By default a test over the limit keeps its result and gets a warning; `--heap strict` throws where the org was recorded to throw, and `--heap off` reports `0`. [ADR 0252](../../agents/adr/0252-approximated-heap.md) holds the sizes against the org's.

## The recorder calls the org directly

`conformance record` asks `sf` for the address and token once, then calls the org's APIs itself, because each start of `sf` costs seconds. It deploys only the classes a run's cases name, with the triggers of their suites, and of those only the ones the org lacks. It asks the org rather than a note on disk, since several people share the scratch orgs. The token stays in the process. Cases that commit records are recorded one at a time in an org and rely on the clean-up after them. Scripts whose text shows that they write nothing run ten at a time. Test classes run one at a time, since an org refuses two runs at once and classes of one run see each other: a counter goes on, and a page's address names the call. A long run shares its cases among the free orgs of the pool and leaves one free for others. Recording runs take turns through a lock per org, shared by every worktree of a machine, so any agent may record, and runs in different orgs go on side by side. A run that names no org takes a free one of the pool of default orgs. The system takes the lock back from a run that dies. A lock file with a process id was rejected: two runs that both find its holder dead can both take it.

Changing the recorder's debug level changes every recording.

## Evidence from outside the recorder

Sending from an org-wide email address rests on one real send in a sandbox: it succeeds and counts as one email invocation. A unit test in `packages/org/src/saving/email/email.test.ts` pins it. An org-wide address together with `setSenderDisplayName` is a Gap.

A project's custom metadata file over a package's record rests on a deploy by hand in a scratch org (#420). Over Async Lib's `btcdev__QueueableJobSetting__mdt` record `All`, the deployed file's label and values applied, a field it left out kept what the record held (the package's `btcdev__QueueableJobName__c`), `xsi:nil` cleared a value, and a file without a label was refused. No case holds it: the recorder deploys only a case's classes, and an override changes a record that other cases read in an org they share. A unit test in `packages/schema/src/layering/layering.test.ts` pins the merge. A file without a label over a package's record is a Gap.

That no edition gives a new org the Read Only profile rests on a query by hand of the profiles of a new Enterprise, Professional and Group scratch org (#22): none lists it. The pool's orgs are Developer Edition, where case soql/498 records the same. A check-only deploy of a `Read Only` profile file to the Enterprise org reported it as created, so source can define one.

## Private code stays out

No class, name, figure or fake from a private org enters the repository. What comes of a run on private code stays in the gitignored `private/` folder. Conformance cases use made-up `Sb_` objects.
