// The phases of the standard plan, by name and in the order they run: those Salesforce documents, and Napex's own two steps (docs/explanation/design/saves.md).

export const standardPlan = [
  'systemValidation',
  'copies',
  'beforeSaveFlows',
  'beforeTriggers',
  'customValidation',
  'deleteRestrictions',
  'duplicateRules',
  'write',
  'afterTriggers',
  'assignmentRules',
  'autoResponseRules',
  'workflowRules',
  'escalationRules',
  'processes',
  'afterSaveFlows',
  'entitlements',
  'parentSave',
  'criteriaBasedSharing',
  'commit',
  'postCommit',
] as const;

export const OWN_PHASES: readonly PhaseName[] = ['copies', 'deleteRestrictions'];

export type PhaseName = (typeof standardPlan)[number];
