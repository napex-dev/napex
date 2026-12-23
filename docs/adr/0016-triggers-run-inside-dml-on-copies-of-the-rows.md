# Triggers run inside DML, on copies of the rows, each on a stack of its own

DML on every object goes through **save attempts** (`saveAttempts` in `packages/stdlib/src/order-of-execution/`, docs/adr/0028). An attempt runs the before triggers, then each row's checks and save, then the after triggers on the rows saved. The interpreter owns trigger code: `NativeContext.runTriggers(sobject, event)` runs every loaded trigger on the object for the event, in load order. The stdlib owns what triggers see: it puts a **trigger event**'s context (`Trigger.new`, `Trigger.old`, their maps, `size`, `operationType`) on a stack in run state, so DML in a trigger gets an event of its own. There is no separate path for an object without triggers: it runs the same attempts with nothing to run in its trigger phases. (This record once said such DML keeps the path it had; that path is gone, docs/adr/0028.)

A trigger's body runs as anonymous Apex does: methods declared in it are the body's own, a field is a local variable, and it is checked as org code (it sees hidden fields). A project loads its `.trigger` files; code reaches a trigger when it names the trigger's object, as an identifier or inside a string (dynamic DML), in `reachable` in `packages/project`. Code that builds the object's name from parts still misses the trigger.

What the org does, from cases `triggers/*` and `triggers/Trg_Tests.cls` (the trigger `Trg_Probe` on `Sb_Trig__c`, run by `Trg_Handler`):

- **Records.** Triggers see copies of the caller's rows: a before trigger's changes are saved, but the caller's record does not get them; only its `Id` is set (003). `Trigger.new` on update holds the whole record, the stored fields with the ones set now (004). After triggers see the records as saved. Before insert, `Trigger.newMap` is null.
- **Read-only.** A field set on an after trigger's record throws `System.FinalException: Record is read-only` (009). `Trigger.old` is read-only as well; `addError` works on both.
- **Order.** Before triggers run before the required-field check, so they may fill a required field (014). An upsert inserts its new rows first, then updates the rest, each with its own events (016).
- **addError.** The row fails with `FIELD_CUSTOM_VALIDATION_EXCEPTION` and the message, no fields (006). The rows that did not fail are saved and their after triggers run, even when all or none then throws and undoes them (006, 008).
- **Save attempts.** When some rows fail and the operation is not all or none, the org undoes the attempt and runs it again with the rows that did not fail: triggers run twice (007, 008). When every row fails, there is no second attempt (010, 017).
- **Exceptions.** A trigger's uncaught exception fails every row of the event with `CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY` and the message `Trg_Probe: execution of BeforeInsert\n\ncaused by: <Type>: <message>\n\n<stack trace>` (009-011). The stack trace starts at the trigger (`Trigger.Trg_Probe: line 3, column 1`), not at the code that ran the DML, so a trigger runs on a call stack of its own. The `DmlException` itself points at the DML statement.
- **Outside a trigger** every `Trigger` property is null, except `isExecuting`, which is false (015).

## Considered options

- **Triggers see the caller's records.** Simpler, but case 003 shows the caller's record keeps its own values and is not the object a trigger sees (`===` is false).
- **Run the trigger on the caller's call stack.** The org's stack trace of a trigger's exception has no caller frames (009-011).
- **The trigger context in the interpreter.** `Trigger.new` and the rest are platform values, as the records and DML results are; the stdlib builds them. The interpreter knows only trigger code, as it knows class code.
- **One save, with no attempts.** Case 007 runs the before trigger twice; a single pass would miss the second run, and the statics a trigger counts with.

## Consequences

- Trigger order between several triggers on one object is the load order. The org does not promise any order.
- `LimitException` and `AssertException` from a trigger are not caught as a row failure; nothing catches them, so they end the transaction. Not recorded.
- Gaps: `merge`, the undelete trigger event (undelete is its own save until #67), `addError` on a field (`r.Name.addError`) or with an Exception, `addError` on a record outside a trigger, the maximum trigger depth (16), a third save attempt, DML on a list of several SObject types where one has triggers, and a failed upsert's message. Rows that fail a check made before triggers run (an Id in an insert, a deleted record) are left out of the triggers; what the org does there is not recorded.
- Records deleted through a master-detail cascade fire no triggers, as the org's documentation says. No case records it.
- System fields (`CreatedDate`, `OwnerId`, ...) are not set on trigger records, as the org store does not keep them.
- `Trigger.new` and the maps are new collections per event; adding to them is not refused as the org would.
- `List.sort()` is implemented for Strings and numbers only, which `Trg_Handler` needs.
- The `Assert` class (`Assert.areEqual`) is not in the stdlib yet; `Trg_Tests` uses `System.assertEquals`.
