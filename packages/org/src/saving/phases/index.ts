// Order of execution, the phases Salesforce documents by name and the standard plan: all of them, in the documented order (docs/explanation/design/saves.md).

import { NotImplementedError } from '@napex/apex-model';
import { afterTriggers } from './after-triggers.ts';
import { beforeTriggers } from './before-triggers.ts';
import { copies } from './copies.ts';
import { customValidation, deleteRestrictions } from './custom-validation.ts';
import { duplicateRules } from './duplicate-phase.ts';
import { parentSave } from './parent-phase.ts';
import { systemValidation } from './system-validation.ts';
import { afterSaveFlows, beforeSaveFlows } from './record-flows.ts';
import { commit, criteriaBasedSharing, isBuilt, postCommit } from './unbuilt.ts';
import { assignmentRules, autoResponseRules, entitlements, escalationRules, processes } from './unbuilt-automations.ts';
import { workflowRules } from './workflow/rules.ts';
import { write } from './write.ts';
import { type PhaseName } from './names.ts';
import { tracedPhase } from '../order-of-execution/trace.ts';
import type { Attempt, Phase, Step } from '../order-of-execution/types.ts';

export const PHASES: Record<PhaseName, Phase> = {
  systemValidation,
  copies,
  beforeSaveFlows,
  beforeTriggers,
  customValidation,
  deleteRestrictions,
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

export function runPlan(at: Attempt, steps: readonly Step[]): void {
  const { trace } = at.host;
  for (const { name, run } of steps) {
    try {
      if (trace && isBuilt(run)) tracedPhase(at, name, () => run(at));
      else run(at);
    } catch (err) {
      if (!at.host.census || !(err instanceof NotImplementedError)) throw err;
      at.host.census.record(err, 'skip-phase');
    }
    if (at.abandoned) return;
  }
}
