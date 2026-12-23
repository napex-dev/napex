# Saves

## One order of execution, one path

A save is one module, `packages/stdlib/src/order-of-execution/`, with one entry point: `save(ctx, { verb, rows, allOrNone, options })`. The DML statement, `Database` methods, flows, `EventBus.publish`, `StandardController` and records the platform creates all call it. There is no shortcut for an object without triggers: two paths had drifted apart before. If saves get slower, fix it inside the module.

Phases are plain functions with names from a closed list, in the order Salesforce documents. A phase runs what the object has at that point; nothing is registered. A misnamed phase fails the typecheck.

A phase that is not built stops with a Gap for a record that source's automation may run for. Assignment, auto-response and escalation rules have no reader yet and are [skipped silently](../../reference/compatibility.md#not-built).

## Platform behaviour is a save plan per object

What Salesforce's application layer does on a save (filling fields, refusing rows, creating other records) is a **save plan**: the standard plan and its differences.

```ts
ContentVersion.insert = standardInsert
  .before('beforeTriggers', fillAndRefuse)
  .after('write', createContentDocument)
```

- The plans of one object family live in one file of `packages/stdlib/src/platform/`. New behaviour is an edit there, never to the save.
- A record the platform creates has a plan of its own, because the org runs a different selection of phases for each. A plan names the **plan probe** recording that pins it; one without is a Gap.
- A plan is per object and verb, never per row: one insert can mix business and person accounts, and triggers see one batch.
- A difference names the org setting it needs. A setting with a value no recording covers is a Gap.
- What the platform fills alike on every object stays in the store as system fields.

## Save attempts

A save runs before triggers, checks, the write and after triggers as one **attempt**. When rows fail and the operation is not all or none, the org undoes the attempt and makes another with the rest, so triggers run twice. When every row fails there is no second attempt.

## Triggers see copies, on a stack of their own

A before trigger's changes are saved, but the caller's record does not get them; only its `Id` is set. After triggers and `Trigger.old` get read-only records. A trigger's exception fails every row of the event, and its stack trace starts at the trigger. Several triggers on one object run in load order, which the org does not promise. Records deleted through a cascade fire no triggers.

## Save checks

Validation rules, required fields, unique fields and duplicate rules run in the order the org was recorded to use, with its codes and messages. Definitions come from source. Exact duplicate matching is built, and a fuzzy method is a Gap until it is recorded.

## A child's change saves its parent

The org saves a parent when a child is inserted, deleted, undeleted or moved, and on an update only when a field its roll-ups read changed. The parent's triggers and checks run, and a failure there fails the child's DML with the parent's error unchanged. A grandparent is saved when the parent's summarized roll-up moved. When one parent is refused, the others still run before the attempt is rolled back.

## Flow order

Flows of one object and trigger type run in this order: trigger order 1 to 1,000, then those without one, then 1,001 to 2,000. Ties, and the flows without a trigger order, go by API name. The org orders the latter by activation date, which a flow file does not hold. This is a known difference; give a flow a trigger order when its place matters.

## Workflow rules

Rules run after the after triggers. The field updates of all rules that fire are made together, in one nested save that runs the before triggers, the write and the after triggers for the rows that changed. In that save `Trigger.old` is the record before the original save. `reevaluateOnChange` runs the rules again, up to five evaluations in all. That the nested save runs no validation rule, duplicate rule or flow comes from the documentation, not a recording.

Outbound messages, flow actions, time-dependent actions and two rules that set one field to different values are Gaps.
