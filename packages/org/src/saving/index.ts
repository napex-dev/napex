// Saving: what happens to rows from a DML statement to the stored record.

export { isSetupObject, mixedDmlError } from './checks/mixed-dml.ts';
export { recordNamedById, saveChecked } from './checks/save-access.ts';
export type { DuplicateFound } from './order-of-execution/types.ts';
export { type Checked, dropLookups, findDuplicates, givenToCheck, matchRecordQuery, storedToCheck } from './duplicates/duplicate-search.ts';
export * from './email/index.ts';
export { deliverEvents, enqueueEvent, queuedEvents, unrunEvents } from './platform-events/event-bus.ts';
export { merge, type Merged } from './merge.ts';
export { PLATFORM } from './objects/index.ts';
export { ROLE_GROUP_TYPES } from './objects/setup-objects.ts';
export { ownRecordTypes } from './order-of-execution/record-type-defaults.ts';
export { commitFieldHistory } from './order-of-execution/field-history.ts';
export { createdPlanFor } from './order-of-execution/choose-plan.ts';
export { type ObjectPlans, type PlatformFamily, SavePlan, STANDARD } from './order-of-execution/save-plan.ts';
export type { DmlRow, RowError, RowResult, SaveOptions, Verb } from './order-of-execution/types.ts';
export { idOf } from './order-of-execution/rows.ts';
export { save } from './order-of-execution/save.ts';
export { OWN_PHASES, standardPlan } from './phases/names.ts';
export type { FlowPort, SaveHost, TriggerPort } from './save-host.ts';
export { undelete, undeleteRows } from './recycle-bin/undelete.ts';
export { emptyRecycleBin } from './recycle-bin/recycle-bin-emptying.ts';
export { loadFieldDefaults } from './new-record-defaults.ts';
export * from './lead-conversion/index.ts';
