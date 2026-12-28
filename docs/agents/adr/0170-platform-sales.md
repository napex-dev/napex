# Opportunity, campaign and line item behaviour is modelled as differences from the standard save plan

## Context

The org derives stage values, contact roles, campaign statuses, schedules and amounts itself.

## Decision

Each derivation runs at its recorded phase, on trigger copies or through created plans, and keeps what a caller or a trigger assigned where the cases show it does.

## Consequences

Moving a phase changes what triggers see. Unrecorded combinations stop with a Gap (Gaps `the ForecastCategory of the ForecastCategoryName <name>`, `a before-save flow that changes an Opportunity stage and assigns Probability or ForecastCategoryName`).

## In the code

- `packages/org/src/saving/objects/campaigns.ts`, `makeStatuses`: A test's new campaign gets no status rows.
- `packages/org/src/saving/objects/campaigns.ts`, `statusesOf`: A test's campaign with no rows of its own has the two all the same (case tests/Tst_CampaignStatuses).
- `packages/org/src/saving/objects/campaigns.ts`, `oneStatus`: Rows of one call that name the same new status are one record: the first one's Id and label, the last one's other fields (case dml/479).
- `packages/org/src/saving/objects/opportunities.ts`, `Filled`: What a row held once it was filled: its stage, and the slot of each field a record may set itself (an assignment makes a new slot).
- `packages/org/src/saving/objects/opportunities.ts`, `valuesOf`: The values of a stage: its OpportunityStage row's, or for a stage the list does not hold those of an omitted one (cases dml/378, 381).
- `packages/org/src/saving/objects/opportunities.ts`, `followName`: ForecastCategory is the category of the name. A name the picklist does not list is refused later by the picklist.
- `packages/org/src/saving/objects/opportunities.ts`, `stagedRows`: The rows that save a stage: their trigger copies, made here so that before-save flows and before triggers see the values.
- `packages/org/src/saving/objects/opportunities.ts`, `stagedRows`: A record type may give a new record its stage.
- `packages/org/src/saving/objects/opportunities.ts`, `fillFromStage`: Before any automation: an insert, and an update that changes the stage, take the stage's values, but a Probability or ForecastCategoryName the caller's record holds. Without a stage change an emptied one is the stored one (cases dml/379, 382).
- `packages/org/src/saving/objects/opportunities.ts`, `followTriggers`: After the before triggers: a stage the automation changed gives its values again, but those a trigger assigned (case dml/382, even the value it was given). An emptied Probability or ForecastCategoryName is the one the triggers were given.
- `packages/org/src/saving/objects/opportunities.ts`, `holdLineTotal`: An Opportunity with line items takes their total for Amount, whatever the update gave: no trigger sees the given one (case dml/477).
- `packages/org/src/saving/objects/opportunities.ts`, `closeOnWin`: An update that wins an opportunity (IsWon becomes true) whose CloseDate lies ahead moves it to today, unless the same update changes the date. The before triggers see the date as it was, the after triggers today; the record in memory keeps it (case dml/521).
- `packages/org/src/saving/objects/opportunity-contact.ts`, `followRole.contacts`: Read before any role is changed: the roles of one call may all be primary.
- `packages/org/src/saving/objects/opportunity-contact.ts`, `dropRole`: A deleted primary role leaves its Opportunity without a contact or primary role; its fields are read while it is still stored. A role deleted by any path loses its primary mark as well, which is why the Opportunity and Contact delete plans run the same step (case tests/Tst_S88Deletes).
- `packages/org/src/saving/objects/products.ts`, `fillTotalPrice`: TotalPrice is Quantity times UnitPrice, as the line item is stored: its before triggers saw none (case products/001). An update that gives no TotalPrice of its own recomputes it (case products/002).
- `packages/org/src/saving/objects/products.ts`, `fillTotalPrice.given`: A TotalPrice the row sets itself stands; one it only carries from a query (the stored value) is recomputed.
- `packages/org/src/saving/objects/products.ts`, `makeSchedules`: Once the line item is stored: its product's default schedules, quantity rows before revenue rows, saved by their own plan, and the quantity, UnitPrice and TotalPrice they leave behind (a repeat raises them), before the after triggers see the line item (case products/001).
- `packages/org/src/saving/objects/products.ts`, `copyRows`: A schedule the platform creates is written as it is: no validation rule, no trigger, not a DML statement (case products/001).
