# The save plan is chosen once per object and verb, and records the platform creates are saved with plans of their own

## Context

Objects differ in what the platform does on save, and some saves create further records.

## Decision

planFor picks the plan at the save entry; a platform-created record is a nested save with its own plan. A kind, plan probe or org setting that no recording covers stops with a Gap (Gaps `org setting <name> = <value> (no recording covers it)`, `a <kind> of <object> (the platform layer has no plan for it)`).

## Consequences

Adding behaviour for an object means adding or extending a plan with a recording, not branching inside a phase.

## In the code

- `packages/org/src/saving/order-of-execution/attempts.ts`, `AttemptLink.plan`: A record the platform creates is saved by the plan of its own (created.ts); without one the plan is chosen by the rows' object and kind.
- `packages/org/src/saving/order-of-execution/attempts.ts`, `saveAttempts`: The save entry: the plan of this object and kind, chosen once for the call's rows (a plan is per object and verb, never per row).
- `packages/org/src/saving/order-of-execution/choose-plan.ts`, `planFor`: The plan an object's save of this kind runs. An object the layer does not know runs the standard plan; on one it knows, a kind with no plan is a Gap unless a recording shows the platform does nothing special.
- `packages/org/src/saving/order-of-execution/choose-plan.ts`, `planFor`: The owner of an Opportunity, Case or Contact of a Private Account reads the Account (case tests/Tst_StdImplicit).
- `packages/org/src/saving/order-of-execution/choose-plan.ts`, `phasesOf`: A setting value no recording covers (a project asked for it): no save runs on a guess, whatever its plan reads (Gap `org setting <name> = <value> (no recording covers it)`).
- `packages/org/src/saving/order-of-execution/choose-plan.ts`, `createdPlanFor`: The plan the org saves a record of `object` by when `by` creates it. A created record with no plan, or whose plan names no plan probe, is a Gap: no guess runs. `dml` says whether its recording shows the save counts as DML (Gaps `a <kind> of <object> created by <object> (the platform layer has no plan for it)`, `a <kind> of <object> created by <object> (its plan has no plan probe recording)`).
- `packages/org/src/saving/order-of-execution/created.ts`, `saveCreated`: Saves the records `by` creates in its `object`, each as a row of one save attempt that is not all or none, with the plan the platform layer names for it (`createdPlanFor`: no plan, or no plan probe, is a Gap). The save is nested (the trigger depth counts it), runs its own triggers and checks, and counts as DML only when the plan's entry says so. It sits inside the attempt of the save that made it, so a rollback of that attempt undoes it. A refused row has its errors in its result: the caller decides what that means.
