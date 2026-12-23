// Workflow rules, the save of a field update: the changed fields are written and the object's update triggers run once more, on the record as it was before the save the rules ran in (cases workflow/001, 006, triggers/024).

import type { ApexObject, NativeContext } from '@napex/plugin-api';
import type { OrgStore } from '../../org-store.ts';
import type { saveAttempts } from '../attempts.ts';
import { nested } from '../once-per-call.ts';
import { STANDARD } from '../save-plan.ts';
import type { RowResult, SaveCall } from '../types.ts';
import type { StoredFields } from '../stored-row.ts';

/**
 * What the org runs for a field update's save: the before triggers, the write and the after triggers. The recordings show the triggers run again (case triggers/024);
 * that no validation rule, duplicate rule or flow does is the documentation's account of the order of execution ("flow triggers are not fired again"), not a recording.
 */
export const REFIRE = STANDARD.only(['beforeTriggers', 'write', 'afterTriggers'], { touches: [] });

/**
 * Saves the records as updates of the rows they are for, nested one level deeper, in an attempt that is not all or none: the errors are in the results,
 * and the save they are part of fails with them. `priors` holds each record's fields before that save, which Trigger.old shows however many times it is re-fired.
 */
export function saveRefire(ctx: NativeContext, store: OrgStore, call: SaveCall, run: typeof saveAttempts, records: ApexObject[], priors: Map<string, StoredFields>): RowResult[] {
  const results: RowResult[] = records.map(() => ({ id: null, errors: [] }));
  const work = { kind: 'update' as const, rows: records, indices: records.map((_, i) => i), results };
  nested(ctx, () => run(ctx, store, { verb: 'update', allOrNone: false, now: call.now }, work, store.records.mark(), { plan: REFIRE, priorFields: priors }));
  return results;
}
