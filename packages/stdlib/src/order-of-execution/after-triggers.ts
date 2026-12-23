// Order of execution, phase after triggers: the object's after triggers, on the rows as stored.

import { showRollups, holdRollups } from '../parent-save.ts';
import { addedError, fire } from './fire.ts';
import { record } from './rows.ts';
import { liveRows, type Phase } from './types.ts';

/** After triggers see the records as saved, read-only. A row an after trigger refuses undoes the attempt (case triggers/008). */
export const afterTriggers: Phase = (at) => {
  const rows = liveRows(at).filter((r) => r.savedAs);
  if (!rows.length) return;
  const { ctx, store, describe: d, parentBaseline } = at;
  const kind = rows[0]!.kind;
  for (const row of rows) row.stored = kind === 'delete' ? undefined : record(d, store.records.get(row.savedAs!)!.fields, true);
  const news = kind === 'delete' ? null : rows.map((r) => r.stored!);
  const olds = kind === 'insert' || kind === 'undelete' ? null : rows.map((r) => r.outgoing!);
  showRollups(ctx, store, d, news, kind === 'insert' ? 'no children' : undefined);
  const failure = fire(ctx, d, kind, false, news, olds);
  for (const row of rows) {
    const error = failure ?? addedError(row.stored ?? row.outgoing);
    if (!error) continue;
    if (parentBaseline) holdRollups(store, row.savedAs!, parentBaseline);
    at.errors.set(row.index, [error]);
  }
};
