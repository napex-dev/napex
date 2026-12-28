# The platform layer fills Task, Event and Email fields at the phase where the org fills them

## Context

Triggers and validation rules see different values depending on when the platform derives a field.

## Decision

Fills happen before the before triggers, refusals after custom validation and derived fields as the row is stored. With Enhanced Email on, a related EmailMessage gets a Task copy saved by the Task plan.

## Consequences

Behaviour follows the recorded cases, and verbs or values without a recording stop with a Gap.

## In the code

- `packages/org/src/saving/objects/activities.ts`, `Rule`: A rule reads and writes the row's stored values, or returns the error the org refuses the save with. Rules run in list order.
- `packages/org/src/saving/objects/activities.ts`, `DEFAULTED`: On insert, a checkbox left unset gets its default and a picklist left unset gets the describe's default (case dml/090). One set to null stays null: the save is refused, see requiredNotNull.
- `packages/org/src/saving/objects/activities.ts`, `closedFollowsStatus`: Keep the original completion time across edits to an already closed task. A status is matched to its TaskStatus case-insensitively and trimmed; one with no row is open. CompletedDateTime is not recomputed when an update puts Status back to the one the Task was inserted with: born Completed, reopened and completed again stays null (tests/Tst_TaskStatusUnlisted).
- `packages/org/src/saving/objects/activities.ts`, `accountFromWhatAndWho`: AccountId (case dml/091): WhatId's Account, or its Opportunity's Account, else null (a custom object has none). With no WhatId it is WhoId's Contact's Account. Recomputed on every save, so changing WhatId changes it.
- `packages/org/src/saving/objects/activities.ts`, `dayOf`: The day number of an instant in the running user's time zone: ActivityDate and EndDate are dates there (case tests/Tst_EventDatesUserZone).
- `packages/org/src/saving/objects/activities.ts`, `eventBeforeTriggers`: What an Event holds when its before triggers run (case dml/101): ActivityDateTime follows the start, and the duration follows start and end. The end, ActivityDate and EndDate come later, see eventDates. Never refuses: eventDates does.
- `packages/org/src/saving/objects/activities.ts`, `eventDates`: Start, end, duration, ActivityDateTime, ActivityDate and EndDate of an Event follow what the row sets (case dml/092). Only the fields the row sets count: the stored end is stale when a save changes the start or the duration.
- `packages/org/src/saving/objects/activities.ts`, `eventDates`: ActivityDate is a day number here (a Date's key).
- `packages/org/src/saving/objects/activities.ts`, `planOf.fillBeforeTriggers`: The before triggers see the fills: the phase leaves them on the row, the before triggers phase puts them on the trigger copy (case dml/101).
- `packages/org/src/saving/objects/activities.ts`, `planOf.refuseRow`: Found on a copy of the row, so nothing is stored: a row the org refuses is refused here, after the validation rules and the required fields.
- `packages/org/src/saving/objects/activities.ts`, `planOf.deriveStored`: The row is stored with its derived fields: the stored fields of the trigger copy are what the write stores.
- `packages/org/src/saving/objects/email.ts`, `fillMessage`: An EmailMessage without a Status starts as 5, Draft, though its describe flags no default (cases dml/100, 141). A Status the row sets is kept.
- `packages/org/src/saving/objects/email.ts`, `fillTemplate`: A template of type text or custom (case messaging/124) starts with TemplateStyle none and UiType Aloha; an explicit none reads back none (case messaging/120). An html template without a letterhead is refused. Other types and styles are not recorded (Gaps `the TemplateStyle of an EmailTemplate of type <type>`, `an EmailTemplate with TemplateStyle <style>`).
- `packages/org/src/saving/objects/email.ts`, `COPY_STATUS`: The Task Status of the copy of a message Status (cases order/005, dml/269): New (0) and Draft (5) are In Progress, every other one is Completed.
- `packages/org/src/saving/objects/email.ts`, `copyTask`: With Enhanced Email on, a message related to a record gets a Task copy of itself, made once the message is stored and before its after triggers (case order/005): subject `Email: <subject>`, status from the message's, a description of its addresses and body, owned by the running user. The message's ActivityId points at the copy as the after triggers see it; the caller's record keeps null. A message with no related record has no copy. All rows of the attempt are copied in one save, so the Task triggers run over the list.
- `packages/org/src/saving/objects/email.ts`, `copyTask.target`: The Task copy of a message related to an Account (case order/005) or to a custom object with activities (case dml/268): the save of RelatedToId accepts only those.
- `packages/org/src/saving/objects/email.ts`, `copyTask.fields`: The Task triggers see the owner already (case order/005).
- `packages/org/src/saving/objects/email.ts`, `copyTask`: The message points at its copy for the after triggers; the caller's own record does not (case order/005).
- `packages/org/src/saving/objects/email.ts`, `markEmail`: The Task copy is a Task like any other (its Status and Priority, IsClosed), and its TaskSubtype is Email once stored: the before triggers saw none (case order/005).
- `packages/org/src/saving/objects/email.ts`, `objects.plans.insert`: Enhanced Email off has no EmailMessage type in the conformance org (case order/006): only the on side is a recording.
