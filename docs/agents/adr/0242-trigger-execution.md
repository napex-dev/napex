# Triggers see copies of the rows, and a chain of triggers is limited to 16 levels

## Context

A trigger can change its records, run DML that re-enters the save, and fail in ways the org reports unchanged through every level.

## Decision

The prior, outgoing and incoming copies are made once per attempt by whichever phase needs them first. Saving owns the trigger context and the loop over the triggers: it makes one context per event, runs the triggers in load order and takes the context away however they end. The program only names its triggers and runs one. The depth limit is applied where triggers run, and an object with no trigger for an event builds no Apex lists.

## Consequences

The caller's own records are never what triggers see. A refusal that wrapped a chain's failure is passed on unchanged.

## In the code

- `packages/org/src/saving/order-of-execution/fire.ts`, `fire`: Runs the object's triggers for an event with its context. A trigger's uncaught exception fails every row of the event (cases triggers/009-011).
- `packages/org/src/saving/order-of-execution/trigger-event.ts`, `runTriggerEvent`: The first trigger to throw stops the rest in a save. In an event delivery it does not, as each trigger is a subscriber of its own (case events/Tst_EventBus).
- `packages/org/src/saving/order-of-execution/fire.ts`, `fire`: An object with nothing on this event runs nothing: no Apex lists are built for it.
- `packages/org/src/saving/order-of-execution/fire.ts`, `fire`: A trigger sees the formula fields of its records, computed from their values as they stand: before insert too, and Trigger.old by its own values (case triggers/058).
- `packages/org/src/saving/order-of-execution/fire.ts`, `fire.fired.newIds`: Before insert, the new records have no Ids yet (case triggers/001).
- `packages/org/src/saving/order-of-execution/fire.ts`, `fire`: A refusal that already wrapped a chain's failure is reported unchanged by every trigger above it (case triggers/023).
- `packages/org/src/saving/order-of-execution/fire.ts`, `fire`: The one that wraps the save the depth refused is the one the frames above pass on.
- `packages/org/src/saving/order-of-execution/fire.ts`, `selfReferenceRefusal`: The refusal of a delete of a record from inside its own before delete or before update trigger, or of an update from inside its before update trigger, however far inside (cases dml/465, 548, 549, 550), or null. An update from inside a before delete trigger goes through (case tests/Tst_S88Refusals). It reads the same contexts as the depth limit, and only those of before update and before delete events refuse.
- `packages/org/src/saving/phases/system-validation.ts`, `systemValidation`: A row refused as a self reference undoes the attempt, unlike the other refusals there: in a list that is not all or none the triggers run again for the rows that are left (case dml/549).
- `packages/org/src/saving/order-of-execution/fire.ts`, `MAX_TRIGGER_DEPTH`: The deepest a chain of triggers may go: each trigger's own DML runs the triggers of its records one level deeper (case triggers/023).
- `packages/org/src/saving/order-of-execution/fire.ts`, `refuseTooDeep`: The save whose triggers would run past the depth fails before any of them runs, naming the first trigger of the event and the events running now, outermost first (case triggers/023).
- `packages/org/src/saving/order-of-execution/fire.ts`, `addedErrors`: A delete or an undelete reports every error a trigger added with the fields of the first one added, none when that is the record's own. An insert or update reports each with its own field (cases dml/1170-1173, dml/1175). Seen from another record (a child whose parent is refused, a ContentVersion whose link is) every error has the first one's fields (case dml/1177); a flow's fault, a conversion and a merge's refused delete read the first error alone, while a merge's refused update returns them all (cases dml/1176, 1178). The other ways a save can receive several of them raise a Gap (Gap `whose triggers add several errors`).
- `packages/org/src/saving/order-of-execution/rows.ts`, `record.id`: A stored record without its auto number has one in the org.
- `packages/org/src/saving/phases/copies.ts`, `makeCopies`: Gives each row the copies that automation before the write sees: `prior` (the stored record), `outgoing` (its read-only copy, `$Record__Prior` and Trigger.old) and `incoming` (the copy that is saved, `$Record` and Trigger.new). The phase `copies` makes them once, so what the before-save flows wrote to `incoming` is what the before triggers see. An undelete has `incoming` alone.
- `packages/org/src/saving/phases/copies.ts`, `makeCopies`: Trigger.old of a workflow field update's re-fire is the record before the save the rules ran in, not the one the last re-fire stored (case workflow/001).
- `packages/org/src/saving/phases/copies.ts`, `makeCopies.own`: An auto number the record carries past the compiler is not the save's: no trigger sees it (case dml/374).
- `packages/org/src/saving/order-of-execution/types.ts`, `AttemptRow.incoming`: The trigger record of what is saved: none for a delete. Triggers see copies (case triggers/003).
- `packages/org/src/formulas/formula.ts`, `fillFormulas.tolerant`: A formula a trigger's records cannot be given stays unset and is marked, so its Gap is raised by the read and by anything that reads the whole record, and a trigger that does not read it runs.
