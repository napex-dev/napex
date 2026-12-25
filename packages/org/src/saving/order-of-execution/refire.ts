// Workflow rules, the save of a field update: the changed fields are written and the object's update triggers run once more, on the record as it was before the save the rules ran in (cases workflow/001, 006, triggers/024).

import type { SaveHost } from '../save-host.ts';
import type { ApexObject } from '@napex/apex-model';
import type { StoredFields } from '../../records/index.ts';
import type { SaveAttempts } from './attempt-work.ts';
import { nested } from './once-per-call.ts';
import { STANDARD } from './save-plan.ts';
import type { RowResult, SaveCall } from './types.ts';

const REFIRE = STANDARD.only(['copies', 'beforeTriggers', 'write', 'afterTriggers'], { touches: [] });

export function saveRefire(host: SaveHost, call: SaveCall, run: SaveAttempts, records: ApexObject[], priors: Map<string, StoredFields>): RowResult[] {
  const results: RowResult[] = records.map(() => ({ id: null, errors: [] }));
  const work = { kind: 'update' as const, rows: records, indices: records.map((_, i) => i), results };
  nested(host, () => run(host, { verb: 'update', allOrNone: false, now: call.now }, work, { plan: REFIRE, priorFields: priors }));
  return results;
}
