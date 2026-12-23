// Platform layer, family workflow tasks: the Task a workflow rule's task action creates (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                                    | Phase           | Org setting | Case         | Documentation |
// | ------------------------------------------------------------------------------------------------------------ | --------------- | ----------- | ------------ | ------------- |
// | A Task is made for the record: its triggers run (before and after insert), it counts as no DML statement     | whole save plan | none        | workflow/014 | none          |
// | The Task is the Task of any other insert (the standard activity plan), with a reminder set                   | whole save plan | none        | workflow/014 | none          |

import { string } from '@napex/plugin-api';
import { sobject } from '../order-of-execution/rows.ts';
import type { PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Phase } from '../order-of-execution/types.ts';
import { taskPlan } from './activities.ts';

/** The plan probe that pinned the workflow task. */
const PROBE = 'workflow/014-task-action.apex';

/** The Task is stored with the subtype Task; the before triggers saw none (as for an email's task, case order/005). */
const markTask: Phase = (at) => {
  for (const row of liveRows(at)) sobject(row.incoming!).fields.set('tasksubtype', { name: 'TaskSubtype', value: string('Task') });
};

export const workflowTasks: PlatformFamily = {
  family: 'workflow tasks',
  objects: [],
  created: [{ object: 'Task', by: 'workflow task', plans: { insert: taskPlan.before('write', markTask, { touches: ['TaskSubtype'] }).pinnedBy(PROBE) } }],
};
