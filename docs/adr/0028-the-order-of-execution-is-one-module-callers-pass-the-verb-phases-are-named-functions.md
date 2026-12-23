# The order of execution is one module: callers pass the verb, phases are named functions, there is one path

A save is the platform's **order of execution**. It lives in one stdlib module, `packages/stdlib/src/order-of-execution/`, with one entry point: `save(ctx, { verb, rows, allOrNone, options })`. A caller passes the Apex verb (`insert`, `update`, `upsert`, `delete`; `undelete` and `merge` are Gaps in `save`) and gets one plain result per row (`{ id, errors, created }`). It never picks a path and never branches on the kind of save. The `Database` plugin, the DML statement and `StandardController` read their arguments, call `save` and build `SaveResult` and the other result classes from the plain results. The first line of each file in the module states its concern.

**What a row's save is** is worked out inside the module. Each row of a **save attempt** carries its row kind (insert, update or delete). An upsert splits by Id: its new rows save as inserts first, then its existing rows as updates, each with its own trigger events (triggers/016).

**Phases are plain functions with names from one closed list**: every phase Salesforce documents (system validation, before-save flows, before triggers, custom validation, duplicate rules, the write, after triggers, assignment rules, auto-response rules, workflow rules, escalation rules, processes, after-save flows, entitlements, roll-ups and the parent save, criteria-based sharing, commit, post-commit work). **The standard plan** is one exported tuple of those names in the documented order, and `PhaseName` is the type of its members; `PHASES` is a record over `PhaseName`, so a renamed or missing phase breaks at typecheck. Nothing is registered per phase: a phase runs what the saved object has at that point (today its Apex triggers, through `NativeContext.runTriggers`, docs/adr/0016). The save entry runs the standard plan for every object. It is the one place spec #73 chooses an object's save plan (docs/adr/0027); there is no other plan and no per-object lookup.

**One path.** There is no separate path for an object without triggers or roll-up parents. Such an object runs the same standard plan, with nothing in its before and after trigger phases. A delete of a role's Group is refused in system validation, whether or not Group has triggers (order/001); a UserRole update makes its Groups follow through the same call in both cases. If `napex test --all` gets slower, the fix goes inside the module (an object with nothing on an event builds no Apex lists for it), never in a second path.

**A phase that is not built** does nothing for an object whose source has no such automation, and stops with a Gap and the missing-automation warning (docs/adr/0025) for a record the source's automation may run for. Workflow rules are the first with a source: the mirror reads the active rules of a `workflows` folder with their plain equals criteria, and the workflow rules phase stops for a record those criteria do not exclude. A rule whose criteria are anything else may run for any record. Record-triggered flows are the second: the mirror reads the active before-save, after-save and before-delete flows of a `flows` folder with the saves each runs on (not their entry filters, so a flow may run for any record of those), and the before-save and after-save flow phases stop for a save of such a kind. Running the flows is spec #52. Assignment rules still have no reader: they run only when a call asks for them, which the save does not model yet.

**Platform behaviour hard-coded in the save** (Task and Event fields, ContentVersion, EmailTemplate, a UserRole and its Groups, PermissionSetAssignment, User, hierarchy custom settings, the org-filled field list) is called from the phase where it ran, unchanged. It is not generalised or registered here: spec #73 moves it into save plans.

**Left in place for later tickets:** the once-per-call checks stay in `dml` (database.ts) until #65; the save checks are phases (#72): validation rules, required fields and the save path's own checks are the custom validation phase, duplicate rules and unique fields the duplicate rules phase. A check sees the rows the attempt stored before it (dml/139), so the duplicate rules phase hands each row the rows that passed ahead of it as pending, as the write will store them; an insert's Id is minted only when a row collides with it. The undelete save is #67; the event bus is #71.

DMLOptions are an argument of `save`, not a side channel: the options of one call never reach the next, and DML a trigger makes starts without them.

## Considered options

- **Keep two paths, fix the drift.** The two had drifted: the delete refusal, the activity-missing check, the Groups' follow on a role update and the record copy without roll-up values each ran on one path. Any new phase (flows, workflow rules) would be wired into both.
- **Register handlers per phase.** The phases are the order Salesforce documents; what runs in them is what the object has. A registry would hide that and invite per-object wiring, which spec #73 owns.
- **A phase list as strings.** A closed type makes a plan that names a phase that is not there a typecheck error.

## Consequences

- A list of rows of several objects saves as one attempt per kind and object, when none of the objects has triggers or a roll-up parent; otherwise it is a Gap (docs/adr/0016).
- A row refused in system validation does not undo the attempt and no trigger runs for it; under all or none it stops the attempt.
- `triggers/024` (a workflow rule's field update) is a Gap, not a pass, until workflow rules are built. The parent role's `DELETE_FAILED` (order/002) is platform behaviour for spec #73.
