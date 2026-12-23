// Order of execution, the phases Salesforce documents by name and the standard plan: all of them, in the documented order (docs/explanation/design/saves.md).

import { NotImplementedError } from '@napex/plugin-api';
import { afterTriggers } from './after-triggers.ts';
import { beforeTriggers } from './before-triggers.ts';
import { customValidation } from './custom-validation.ts';
import { duplicateRules } from './duplicate-rules.ts';
import { parentSave } from './parent-save.ts';
import { systemValidation } from './system-validation.ts';
import { afterSaveFlows, beforeSaveFlows } from './record-flows.ts';
import {
  assignmentRules,
  autoResponseRules,
  commit,
  criteriaBasedSharing,
  entitlements,
  escalationRules,
  postCommit,
  processes,
} from './unbuilt.ts';
import { workflowRules } from './workflow-rules.ts';
import { write } from './write.ts';
import type { Attempt, Phase } from './types.ts';

/** The standard plan: every phase Salesforce documents, in the documented order. It is also the closed list of names a save plan picks from. One name per line. */
export const standardPlan = [
  'systemValidation',
  'beforeSaveFlows',
  'beforeTriggers',
  'customValidation',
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

/** A phase's name: one of the standard plan's. */
export type PhaseName = (typeof standardPlan)[number];

/** A phase by its name: a name the plan lacks, or one that is renamed, breaks here at typecheck. */
export const PHASES: Record<PhaseName, Phase> = {
  systemValidation,
  beforeSaveFlows,
  beforeTriggers,
  customValidation,
  duplicateRules,
  write,
  afterTriggers,
  assignmentRules,
  autoResponseRules,
  workflowRules,
  escalationRules,
  processes,
  afterSaveFlows,
  entitlements,
  parentSave,
  criteriaBasedSharing,
  commit,
  postCommit,
};

/** Runs a plan's phases on an attempt, in order, until one asks to stop. */
export function runPlan(at: Attempt, phases: readonly Phase[]): void {
  for (const phase of phases) {
    try {
      phase(at);
    } catch (err) {
      // A census run (docs/explanation/design/tests.md) skips a phase that met a Gap and goes on with the next.
      if (!at.ctx.census || !(err instanceof NotImplementedError)) throw err;
      at.ctx.census.record(err, 'skip-phase');
    }
    if (at.stop || at.abandoned) return;
  }
}
