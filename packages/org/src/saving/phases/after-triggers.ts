// Order of execution, phase after triggers: the object's after triggers, on the rows as stored.

import { showRollups } from '../parents/parent-rollups.ts';
import { holdRollups } from '../order-of-execution/refusal.ts';
import { addedError, fire } from '../order-of-execution/fire.ts';
import { record } from '../order-of-execution/rows.ts';
import { liveRows, type Phase } from '../order-of-execution/types.ts';

export const afterTriggers: Phase = (at) => {
  const rows = liveRows(at).filter((r) => r.savedAs);
  if (!rows.length) return;
  const { host, store, describe: d, parentBaseline } = at;
  const kind = rows[0]!.kind;
  for (const row of rows) row.stored = kind === 'delete' ? undefined : record(d, store.records.get(row.savedAs!)!.fields, true);
  const news = kind === 'delete' ? null : rows.map((r) => r.stored!);
  const olds = kind === 'insert' || kind === 'undelete' ? null : rows.map((r) => r.outgoing!);
  showRollups(host, store, d, news, kind === 'insert' ? 'no children' : undefined);
  const failure = fire(host, d, kind, false, news, olds);
  for (const row of rows) {
    const error = failure ?? addedError(row.stored ?? row.outgoing);
    if (!error) continue;
    if (parentBaseline) holdRollups(host.run, row.savedAs!, parentBaseline);
    at.errors.set(row.index, [error]);
  }
};
