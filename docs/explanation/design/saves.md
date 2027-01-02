# Saves

## One order of execution, one path

A save is one part, `packages/org/src/saving/`, with one entry point: `save(host, { verb, rows, allOrNone, options })`. The DML statement, `Database` methods, flows, `EventBus.publish`, `StandardController` and records the platform creates all call it. There is no shortcut for an object without triggers: two paths had drifted apart before. If saves get slower, fix it inside the module.

Phases are plain functions with names from a closed list, in the order Salesforce documents; they are in `saving/phases/`, and `phases/names.ts` lists the order. A phase runs what the object has at that point; nothing is registered. A misnamed phase fails the typecheck.

The `SaveHost` is all a save knows of the program around it. Saving declares the ports for triggers and flows there, and `classes/src/apex-host/` fills them. The trigger port only answers which triggers an object has for an event, each with its name and a way to run it. Saving sets up what `Trigger.new` and the rest return, runs the triggers in order and decides whether a failure stops the rest: it does in a save, and does not when platform events are delivered. With `--trace`, each phase writes a line with its object and rows, and a line for each row it refuses; a phase that does nothing writes none, and a run without the flag builds no line.

A phase that is not built stops with a Gap for a record that source's automation may run for. Its module is `packages/org/src/saving/phases/unbuilt-automations.ts`, and `automationNamed` words the Gap and the list of `napex gaps` alike.

- Assignment rules start only for a save whose `DmlOptions` ask, given with the call or set on the record (cases order/053, 054). Auto-response rules follow `triggerAutoResponseEmail`, which rests on the Apex Reference Guide: their email leaves nothing a test can read, and a rule needs a sender address verified in the org, so none is recorded.
- Escalation rules stop a save that meets an entry, though the row shows nothing of it (case order/055).
- A process stops a save when its decisions lead to an action, and one that runs only for a new record leaves an update (cases workflow/016-018). The flow runner walks them, `packages/flow/src/running/unbuilt-start.ts`.
- Conditions Napex cannot tell stop too, naming the automation.
- A query of `SlaProcess` stops when source has an entitlement process, because an empty answer would let a test go on without it.

## What a user leaves out is marked

`--leave-out` takes a flow, or an automation that is not built, out of every save. The choice is the user's, because Napex cannot know whether it matters to a test, and it stays visible, because a pass without it proves less. So the part that would start it asks the port `leavesOut` with a way to tell whether it starts, and the run notes only what would have. Conditions that cannot be told count as met. A test carries what it met and what its `@TestSetup` met; a script and a preview warn.

A Gap of one carries the name to leave out beside its text (`canLeaveOut`), never in it: the text is what Gaps are counted by. The names are those of the Metadata API, `<Type>:<name>`, since a flow and a rule may share a name. A rule asked for by Id is named by its `AssignmentRule` row, because an Id made from source changes with the source.

## Platform behaviour is a save plan per object

What Salesforce's application layer does on a save (filling fields, refusing rows, creating other records) is a **save plan**: the standard plan and its differences.

```ts
ContentVersion.insert = standardInsert
  .before('beforeTriggers', fillAndRefuse)
  .after('write', createContentDocument)
```

- The plans of one object family live in one file of `packages/org/src/saving/objects/`. New behaviour is an edit there, never to the save.
- A record the platform creates has a plan of its own, because the org runs a different selection of phases for each. A plan names the **plan probe** recording that pins it; one without is a Gap.
- A plan is per object and verb, never per row: one insert can mix business and person accounts, and triggers see one batch.
- A difference names the org setting it needs. A setting with a value no recording covers is a Gap.
- What the platform fills alike on every object stays in the store as system fields.

## Batches

A call saves its rows 200 at a time, and a batch goes through the whole order of execution, parent saves and after-save flows included, before the next one starts (cases dml/1233 to 1247, workflow/019). So a batch's triggers see what the earlier ones stored, static variables go on, and the call stays one DML statement with one set of limits.

- A list of several objects is cut where the object changes too, and may have ten batches at most. A list of one object has no such limit.
- An upsert is cut first. Each batch then matches its own keys, saves its inserts and then its updates. A key given twice is refused within a batch; in two batches the second updates what the first inserted.
- A delete of one object is cut only when the list was made as a `List<SObject>`. A `List<Account>`, a query and a list of Ids go in one run.
- An undelete has one run for each object, whatever the list. The org orders the objects in a way that is not known.
- The saves of parents, and `Test.loadData`, are not cut.

## Save attempts

A batch runs before triggers, checks, the write and after triggers as one **attempt**. When rows fail and the operation is not all or none, the org undoes the attempt and makes another with the rest, so triggers run twice. When every row fails there is no second attempt. An all or none call makes one attempt of each batch, undoes those with a failed row, and throws after the last, with the failed rows of all of them (case dml/1236).

## The undo point

A refused DML and a rolled-back savepoint take back more than records, and not the same things. An **undo point** has an outcome for each: `refuse()` and `rollBack()`. Every kind of state an org run holds is one field of `OrgRun` (`packages/org/src/records/run/run-state.ts`), and one table (`org-run.ts`) says how each is made, undone and carried, so a kind that leaves one out does not compile. A save call takes a point before its first group of rows, and each attempt takes its own. A failed attempt goes back to the attempt's point. All or none goes back to the call's, so the rows of types saved earlier are undone in full, with their jobs. `Database.setSavepoint` takes a point and `Database.rollback` rolls back to it.

| State | `refuse()` | `rollBack()` |
| --- | --- | --- |
| Records | undone | undone |
| Queueables | dropped | dropped |
| `@future` calls | still run | still run |
| Counts in `Limits`: DML, queries, searches, immediate publishes, async calls, the Queueable count | as they were | kept |
| Pending DML, for callouts | still pending | as at the savepoint |
| Batch and scheduled jobs | dropped | dropped |
| Scheduled job names | free again, but see below | free again, but see below |
| Savepoints set since | gone | gone after the one rolled back to |
| `System.abortJob` | undone, the job runs | undone, the job runs |

A refusal is as if the statement had not run, apart from what the org cannot take back. A rollback takes back data and queued jobs, and leaves what was counted. The evidence is in the cases tests/Tst_RefusedListJobs, tests/Tst_JobsOfRefusedDml, tests/Tst_JobsAfterUndo, tests/Tst_JobsAfterUndoNext and tests/Tst_HttpDml. A savepoint set inside refused work is gone with it: the second attempt of a partial save cannot roll back to one the first attempt set (case tests/Tst_SavepointOfRefused).

The org does not fully take back a dropped scheduled job. `System.schedule` accepts its name again, but the new job never runs: at `Test.stopTest` it is `Aborted` and its `CronTrigger` is gone. The same holds in the second attempt of a partial save, so a trigger that schedules a job named after a surviving row leaves it unrun (cases tests/Tst_JobsAfterUndo, tests/Tst_JobsAfterUndoNext). A job that was scheduled and then aborted in the undone work counts too (case tests/Tst_UndoneScheduleEdges). The name is forgotten when `@TestSetup` ends, so an undo there does not stop a job of the test method (case tests/Tst_UndoneSetupSchedule).

A scheduled job runs at `Test.stopTest` when its name is scheduled then. This has an odd result without any undo: an aborted job runs after all when a later job takes its name (case tests/Tst_UndoneScheduleEdges).

A `@future` call has no `AsyncApexJob` row in a test until it runs, so a test cannot abort one (case tests/Tst_UndoneScheduleEdges).

Published platform events are not in the list. In a test the org delivers an event published by the undone work, after commit or immediately, after a refusal and after a rollback alike, and one delivery per publish: a row tried again publishes twice. Only what `Limits` counted for the publish goes back with a refusal (case events/Tst_UndoneEvents). This says nothing about a whole transaction that fails.

An Apex action of a flow that throws loses the rows it saved, also when a fault path goes on (case events/Tst_PublishThenCallout, `aFailedActionLosesItsOwnRows`). An event that waits for the commit is pending work for a callout, one published immediately is not.

Publishing through `EventBus` in user mode, which is the default from API 67, needs read and create on the event, and a refused event still counts as DML (case events/Tst_PlainPublishAccess). A publish callback waits on the event bus until a test delivers: the callbacks run first, one per publish call, as the Automated Process user and in the caller's limits, then the triggers and flows take everything queued, what the callbacks published included. A callback that throws does not stop the rest and keeps its DML (cases events/Tst_PublishAccess, Tst_PublishCallback).

Lead conversion takes a point for the whole list and one for each conversion. A refused conversion goes back to its own point. All or none still converts the rest, whatever refused the first, so their `@future` calls run, and then goes back to the list's point. Its exception reports every refused lead, the first one in the message (cases tests/Tst_RefusedConvert, tests/Tst_RefusedConvertStatus). Before that, a list converts in bulk: the triggers see every row. After a validation rule, `addError` or a Lead trigger's exception the bulk attempt goes back, keeping its `@future` calls, and each lead converts again by itself (case tests/Tst_RefusedConvertBulk). `addError` in a conversion trigger refuses its lead as a validation rule does (case dml/911). Another refusal of a list, a lead named twice and an existing Account or Contact with update triggers are Gaps.

Duplicate signatures and the transaction's first DML, which decides mixed DML, are not in the list either: the org takes neither back. A dropped Queueable's signature still refuses the next one, on a row tried again too, and DML that was refused or rolled back still counts as the transaction's first (cases tests/Tst_UndoneSignature, tests/Tst_UndoneMixedDml).

After-save flow runs are not in the list, because nothing is remembered past a save. A record's after-save flows are skipped only in a save nested in another save of that record, which runs them itself, when its own after-save flows are due, on the record as then stored. A before update trigger cannot start such a nested save: the org refuses to update or delete a record from inside its own before update trigger, also through another record or a parent save, with `SELF_REFERENCE_FROM_TRIGGER` (cases dml/548, 549, 550). Saves of a record that come one after another each run them, in a trigger too, with or without a rollback between (cases dml/545, 546, 547).

## Triggers see copies, on a stack of their own

A before trigger's changes are saved, but the caller's record does not get them; only its `Id` is set. After triggers and `Trigger.old` get read-only records. A trigger's exception fails every row of the event, and its stack trace starts at the trigger. Several triggers on one object run in load order, which the org does not promise. Records deleted through a cascade fire no triggers.

## Save checks

Validation rules, required fields, unique fields and duplicate rules run in the order the org was recorded to use, with its codes and messages. A check is a function of the row, its schema and the little it reads beside them (`saving/checks/checked.ts`). Definitions come from source. Exact duplicate matching is built, and a fuzzy method is a Gap until it is recorded.

## A child's change saves its parent

The org saves a parent when a child is inserted, deleted, undeleted or moved, and on an update only when a field its roll-ups read changed. The parent's triggers and checks run, and a failure there fails the child's DML with the parent's error unchanged. A grandparent is saved when the parent's summarized roll-up moved. When one parent is refused, the others still run before the attempt is rolled back.

## Flow order

Flows of one object and trigger type run in this order: trigger order 1 to 1,000, then those without one, then 1,001 to 2,000. Ties, and the flows without a trigger order, go by API name. The org orders the latter by activation date, which a flow file does not hold. This is a known difference; give a flow a trigger order when its place matters. A run in which a phase of a save runs more than one such flow of one object warns, naming them:

```
flows Alpha and Zeta run before save on Widget__c without a trigger order: the org runs them by activation date, which source does not hold, and this run took them by API name. Give each a trigger order
```

## Workflow rules

Rules run after the after triggers. The field updates of all rules that fire are made together, in one nested save that runs the before triggers, the write and the after triggers for the rows that changed. In that save `Trigger.old` is the record before the original save. `reevaluateOnChange` runs the rules again, up to five evaluations in all. That the nested save runs no validation rule, duplicate rule or flow comes from the documentation, not a recording.

Outbound messages, flow actions, time-dependent actions and two rules that set one field to different values are Gaps.
