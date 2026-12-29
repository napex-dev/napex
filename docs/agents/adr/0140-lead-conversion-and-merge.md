# Lead conversion and merge save through the order of execution in the org's order

## Context

Both operations insert, update and delete several records, and projects have triggers on them.

## Decision

Every record goes through the save entry, the platform's own updates and deletes included: the lead's update and a merge's master update run the plan of an update (validation rules, flows, workflow rules) but no duplicate rule (cases dml/911, 912), and a merge's delete of the duplicates runs the delete plan with the children moved on the way. Existing targets only take values they lack, custom field mappings come from LeadConvertSettings, a refused merge or conversion goes back whole, and merge runs delete triggers before the master's update triggers.

## Consequences

Writing the store directly would skip triggers and rollback.

## In the code

- `packages/apex/classes/src/database/lead-convert.ts`: Lead conversion (cases dml/354, dml/355): Database.LeadConvert, Database.convertLead and Database.LeadConvertResult. A converted lead makes an account, a contact and an opportunity (or uses the ones named), takes the values of the standard lead field mapping, and is itself updated as converted. The mapping of custom fields comes from the project's LeadConvertSettings source (case dml/342): a record the conversion makes takes them, an account it uses as it is does not.
- `packages/org/src/saving/lead-conversion/converted-records.ts`, `ACCOUNT_FROM_LEAD`: The lead field and the field it fills, by the standard mapping (case dml/354: the lead's Description goes to the contact only, its Company to the account's Name and the opportunity's).
- `packages/apex/classes/src/database/lead-convert.ts`, `stateOf`: The settings a LeadConvert holds in its fields (`lc.convertedStatus = ...` and `lc.setConvertedStatus(...)` are the same).
- `packages/org/src/saving/lead-conversion/converted-records.ts`, `fillEmpty`: An account or contact the conversion uses as it is takes the mapped values only where it has none (case dml/476).
- `packages/org/src/saving/lead-conversion/convert.ts`, `insertedIds`: The records the conversion saves go through the save plan, so the triggers of the object run. The org counts the call, one statement and a row per convert, and none of these inserts. It inserts a list as a partial DML that is not tried again: the other rows' after triggers run once before the conversion goes back (case tests/Tst_S88Convert).
- `packages/org/src/saving/lead-conversion/convert.ts`, `converted`: The insert makes the contact the opportunity's primary contact role (objects/opportunity-contact.ts, case dml/476).
- `packages/org/src/saving/lead-conversion/convert.ts`, `blocked`: A Lead trigger's exception is told as a failed conversion, with the org's sentence before the trigger's own message (case tests/Tst_RefusedConvert).
- `packages/org/src/saving/lead-conversion/convert.ts`, `ownerIsInactive`: A conversion that creates an account, contact or opportunity is refused when the owner named, or else the lead's, is inactive; one that creates nothing keeps the lead's inactive owner and succeeds (case tests/Tst_InactiveOwnerElsewhere). One that creates nothing and names an inactive owner is the Gap `a lead conversion that creates no record and names an inactive owner`.
- `packages/org/src/saving/lead-conversion/convert.ts`, `convertLeads`: All or none converts every lead before it refuses, whatever refused the first, and reports them all (cases tests/Tst_RefusedConvert listAllOrNoneRefusedFirst, tests/Tst_RefusedConvertStatus). The list runs in bulk first (`convertList`): after a Lead trigger's exception the bulk attempt goes back and each lead converts by itself (case tests/Tst_RefusedConvertBulk).
- `packages/org/src/saving/lead-conversion/convert.ts`, `converted.leads`: The lead is updated as converted, by an update of what the conversion sets: everything an update runs, runs on it (case dml/911).
- `packages/org/src/saving/lead-conversion/convert.ts`, `refuseUnrequired`: The recording orgs have "Require Validation for Converted Leads" on, the default. With it off nothing is recorded, so a Lead with anything it would govern is a Gap (`a lead conversion without "Require Validation for Converted Leads", on a Lead with triggers, validation rules, flows or workflow rules`). Source that does not say is taken as the default.
- `packages/apex/classes/src/database/lead-convert.ts`, `register.instance.setSendNotificationEmail`: Whether the new owner is mailed about the records (case dml/464). The mail itself is nothing Apex reads, so none is sent.
- `packages/apex/classes/src/database/lead-convert.ts`, `leadConvertClasses.register.resultValue`: The class Database.LeadConvertResult and its getters are database-result-types.ts's (case dml/243): a conversion fills the same state a JSON result has.
- `packages/org/src/saving/merge.ts`, `merge.access`: A user who may not read the object is refused before the merge starts (case tests/Tst_MinimumAccessStandard).
- `packages/org/src/saving/merge.ts`, `merge.losers`: The losing records' delete triggers run first, before and after the delete, and then the master's update triggers, even when it set nothing (case triggers/056).
- `packages/org/src/saving/merge.ts`, `handOver`: The children move between the before delete triggers and the delete, so it takes none of them with it.
- `packages/org/src/saving/merge.ts`, `stopAtARefusal`: A refusal of one duplicate ends the delete there: no after delete trigger sees the others (case dml/909).
- `packages/org/src/saving/merge.ts`, `deleteFailed`: A trigger's refusal of the delete, by `addError` or an exception, is `DELETE_FAILED`; of the master's update it keeps the code of any update (case dml/909).
- `packages/org/src/saving/merge.ts`, `refuseUnbuilt`: Delete flows on the duplicates are not recorded (Gap `merge of <object>, which has delete flows`).
- `packages/org/src/saving/merge.ts`, `AUTOMATION_RECORDED`: The objects whose validation rules, flows and workflow rules a merge was recorded running (cases dml/910, 912). A Case or an Individual with any is a Gap (`merge of <object>, which has flows, workflow rules or validation rules`).
- `packages/apex/classes/src/database/database-merge.ts`, `mergeClasses.register.overloads`: A duplicate given as one record or Id returns the one result; a list returns a list of it. The list types are one overload to the runtime (erased).
