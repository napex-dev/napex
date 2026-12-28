# Workflow rules run after the after triggers, and their field updates re-fire only the update triggers

## Context

The recordings show how the org evaluates rules and saves field updates, and leave some combinations open.

## Decision

Field updates of all rows are saved together in a nested save limited to the before triggers, write and after triggers, with Trigger.old showing the values before the original save. Re-evaluation is capped, and what is not recorded stops with a Gap (Gap `workflow rules: <what>`).

## Consequences

The re-fire runs no validation rule, duplicate rule or flow, as the org does (case tests/Tst_S88Refusals).

## In the code

- `packages/org/src/saving/phases/workflow/rules.ts`, `workflowRules`: After the after triggers, the object's workflow rules are evaluated for each saved row; the field updates of the rules that fire are saved together, and the update triggers run once more on them (cases workflow/*, triggers/024). An object whose source has no rule does nothing.
- `packages/org/src/saving/phases/workflow/criteria.ts`, `textHolds`: A text test: the comparison ignores case (case workflow/008), and a blank holds none of them, except the negative tests.
- `packages/org/src/saving/phases/workflow/criteria.ts`, `numberHolds`: A number test: a blank number is 0 for the order tests and equals nothing (case workflow/008).
- `packages/org/src/saving/phases/workflow/criteria.ts`, `multiHolds`: A multi-select test: `includes A,B` holds when any of the listed values is selected, `excludes` when none is; a blank selects none (case workflow/009).
- `packages/org/src/saving/phases/workflow/criteria.ts`, `dateHolds`: A date test against `M/D/YYYY`: a blank date is before every date (case workflow/010). The other operations are not recorded (Gap `workflow rules: <what>`).
- `packages/org/src/saving/phases/workflow/field-updates.ts`, `literal`: A literal as the field holds it. A checkbox literal is `1` or `0`: the text `true` changes nothing in the org (case workflow/005).
- `packages/org/src/saving/phases/workflow/field-updates.ts`, `neighbour`: The entry that follows or precedes the current one in the picklist; a value at the end stays, and a blank field gets the first for the next value (case workflow/003).
- `packages/org/src/saving/phases/workflow/field-updates.ts`, `lookup`: A lookup update that names a queue: the Id of the queue of that developer name (case workflow/012). A user or a record type is not built: a user's name is the org's own.
- `packages/org/src/saving/order-of-execution/refire.ts`, `REFIRE`: What the org runs for a field update's save: the before triggers, the write and the after triggers. The recordings show the triggers run again (case triggers/024), and no validation rule, duplicate rule or flow (case tests/Tst_S88Refusals).
- `packages/org/src/saving/order-of-execution/refire.ts`, `saveRefire`: Saves the records as updates of the rows they are for, nested one level deeper, in an attempt that is not all or none: the errors are in the results, and the save they are part of fails with them. `priors` holds each record's fields before that save, which Trigger.old shows however many times it is re-fired.
- `packages/org/src/saving/phases/workflow/rules.ts`, `MAX_EVALUATIONS`: The most times the rules are evaluated for one save: the first, and the re-evaluations that changed fields ask for.
- `packages/org/src/saving/phases/workflow/rules.ts`, `same`: Whether two values are the same text (exactly, whatever case) or the same value.
- `packages/org/src/saving/phases/workflow/rules.ts`, `actionsOf`: What a rule that fired does: field updates, tasks, and email alerts, which change nothing a run sees (case workflow/013). Other actions, and time-dependent ones, are not built.
- `packages/org/src/saving/phases/workflow/rules.ts`, `checkAlert`: An email alert a rule names must be in the source with its template. A test run sends nothing, counts no email and fires no trigger for it (case workflow/013).
- `packages/org/src/saving/phases/workflow/rules.ts`, `changeFor`: What the rules that fire for a row change in it. Two rules that set one field to different values are not built: the order the org applies them in is not recorded (case workflow/007) (Gap `workflow rules: <what>`).
- `packages/org/src/saving/phases/workflow/rules.ts`, `changeFor.changed`: A field the update leaves as it is changes nothing, and fires no trigger again (case workflow/006).
- `packages/org/src/saving/phases/workflow/rules.ts`, `refuseUndelete`: Whether the rules run on an undelete is not recorded: a record that meets none of their criteria has nothing to run, any other stops with a Gap (Gap `workflow rules: <what>`).
- `packages/org/src/saving/objects/workflow-tasks.ts`, `markTask`: The Task is stored with the subtype Task; the before triggers saw none (as for an email's task, case order/005).
