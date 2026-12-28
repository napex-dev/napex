# Every object runs the standard plan, and platform behaviour is written as named differences from it

## Context

Salesforce's own application layer adds behaviour to some objects, some of it only when an org setting is on.

## Decision

A save plan is per object and verb, never per row. Each difference names its anchor phase, the setting it needs and the fields it touches, and is pinned by a probe case.

## Consequences

An unread setting, a kind of save without a plan and a created record without a probe are Gaps. A census run reads an unread setting as off.

## In the code

- `packages/org/src/saving/phases/names.ts`, `standardPlan`: The standard plan: every phase Salesforce documents, in the documented order. It is also the closed list of names a save plan picks from. One name per line.
- `packages/org/src/saving/phases/index.ts`, `runPlan`: A census run (docs/explanation/design/tests.md) skips a phase that met a Gap and goes on with the next.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `DifferenceTerms.when`: The org setting the difference needs: with the setting off it is not applied (an org without Person Accounts runs the standard plan for Account). Without one it always applies.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `DifferenceTerms.recorded`: The setting values a recording covers; a value outside the list is a Gap. Both, unless the plan says otherwise.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `DifferenceTerms.touches`: The fields of the object the difference reads or writes: a test checks each is in the schema of every org variant the difference applies under.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `SavePlan`: A plan: the standard plan and the differences applied to it in the order they were written. A plan is per object and verb, never per row.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `SavePlan.probeCase`: The plan probe case that pinned the plan: a repository test lists the plans whose probe predates a phase of the standard plan.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `PlainVerb`: A verb on an object the platform layer knows where a recording shows the platform does nothing special: it runs the standard plan, and names the case that shows it.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `ObjectPlans.newDefaults`: The values a new record of the object holds with defaults (`newSObject(null, true)`), by field. The plan's fill phase gives a saved record the same value: one constant serves both.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `CreatedPlans`: The plans of one kind of record the platform creates, keyed by what creates it (`by`): the org saves the same object differently by origin. A phase saves such records with `at.saveCreated(by, object, kind, records)`.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `CreatedPlans.plans`: A plan names its plan probe (`.pinnedBy`): a created record whose plan has none is a Gap. A kind left out is a Gap.
- `packages/org/src/saving/parents/platform-rollups.ts`, `PlatformRollup`: A field of a parent the platform keeps as a roll-up of its children, though the describe does not call it one (`Opportunity.Amount` of its line items). The parent save (docs/explanation/design/saves.md) saves the parent when a child moves it, with the field set to the folded value.
- `packages/org/src/saving/order-of-execution/save-plan.ts`, `settingOf`: A census run (docs/explanation/design/tests.md) reads an unread setting as off.
- `packages/org/src/saving/order-of-execution/choose-plan.ts`, `resolve`: A plan that names a phase an earlier difference left out is a mistake in the plan, not in the user's code.
