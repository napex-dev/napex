// Order of execution, phase workflow rules: the active workflow rules of the object's source, run over the rows just saved (docs/explanation/design/saves.md; the rules are in workflow/).

import { runWorkflowRules } from './workflow/rules.ts';
import type { Phase } from './types.ts';

/**
 * After the after triggers, the object's workflow rules are evaluated for each saved row; the field updates of the rules that fire are saved
 * together, and the update triggers run once more on them (cases workflow/*, triggers/024). An object whose source has no rule does nothing.
 */
export const workflowRules: Phase = (at) => {
  if (at.describe.workflowRules?.length) runWorkflowRules(at);
};
