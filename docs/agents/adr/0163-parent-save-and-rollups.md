# A child change that moves a roll-up saves the parent through the normal save

## Context

Roll-up values are not stored, yet parent triggers and save checks must see them before and after the child's change.

## Decision

Parents are saved when a child is added, removed or changes a field their roll-ups read, and roll-up values are computed onto the trigger records. A refused parent holds the values it had before the child's DML until the save ends.

## Consequences

Trigger.old and Trigger.new read the store at different marks, and stored records never keep the computed values.

## In the code

- `packages/org/src/records/run/run-state.ts`, `SaveState.heldRollups`: Parents whose parent save was refused, each with the mark their roll-ups are read from until that save ends (parent-save.ts).
- `packages/org/src/saving/parents/parent-rollups.ts`, `platformRollupFields`: The fields of a parent the platform keeps as roll-ups of one child (`Opportunity.Amount` of its line items), folded over the stored children now: the parent save that child causes sets them on the parent's update, so its triggers and save checks see the new value, as for a roll-up field. A save another child causes leaves them as they are stored, set by hand or null (cases rollups/001, 002).
- `packages/org/src/saving/parents/parent-rollups.ts`, `parentSaveErrors`: The errors a child's rows get from the saves of their parents. The org saves a parent when a child of it is inserted, deleted, undeleted or moved to or from it, and when an update changes a field its roll-ups read: the summarized field or a filter's. An update that changes none of them saves no parent, and a roll-up that ends at the value it had still counts (cases dml/150, 153). All the parents of one object are saved in one call.
- `packages/org/src/saving/parents/parent-rollups.ts`, `readAt`: A field of a row as it read before the DML: its own roll-ups and formulas are computed over the records of then.
- `packages/org/src/saving/parents/parent-rollups.ts`, `showRollups`: Gives a trigger's records their roll-up values, as they were at `state` or as they are now: in a parent save Trigger.old has the values before the child's DML and Trigger.new the values now, and a record that is being inserted has those of no children (case dml/150). A roll-up has no stored value, so a trigger would read null.
- `packages/org/src/saving/parents/parent-rollups.ts`, `showRollups`: The store goes to the mark and back once for all the records.
- `packages/org/src/saving/parents/parent-rollups.ts`, `withoutRollups`: A record's fields as they are stored: without the roll-up values its trigger records were given.
- `packages/org/src/saving/order-of-execution/refusal.ts`, `holdRollups`: A parent whose save was refused keeps the roll-up values it had before the child's DML (`state`), while the other parents of that save go on to save theirs (case dml/151: the grandparent's total leaves the refused parent's kids out).
