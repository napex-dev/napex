// Order of execution, phase before triggers: the trigger copies of the rows, the fields the platform fills before them, and the object's before triggers.

import { showRollups } from '../parent-save.ts';
import { fillInsertDefaults } from './default-fields.ts';
import { fire } from './fire.ts';
import { record, sobject } from './rows.ts';
import { makeCopies } from './trigger-copies.ts';
import { liveRows, type Phase } from './types.ts';

/**
 * Triggers see copies: changes in a before trigger are saved but the caller's record does not get them (case triggers/003).
 * They see roll-up values: those of a parent save as they were before the child's DML and as they are now (case dml/150).
 * A trigger's uncaught exception fails every row of the event. An object with no trigger runs nothing here.
 */
export const beforeTriggers: Phase = (at) => {
  const rows = liveRows(at);
  if (!rows.length) return;
  const { ctx, store, describe: d, parentBaseline } = at;
  const kind = rows[0]!.kind;
  // There is no before undelete event: the row only has the fields it comes back with, for the unique check.
  if (kind === 'undelete') {
    for (const row of rows) row.incoming = record(d, store.records.get(row.id!)!.fields);
    return;
  }
  makeCopies(at, rows);
  const olds = kind === 'insert' ? null : rows.map((r) => r.outgoing!);
  const news = kind === 'delete' ? null : rows.map((r) => r.incoming!);
  showRollups(ctx, store, d, olds, parentBaseline);
  showRollups(ctx, store, d, news, kind === 'insert' ? 'no children' : undefined);
  // The fields a plan filled for the before triggers to see (cases dml/100, 101).
  if (news) for (const row of rows) for (const [k, slot] of row.filled ?? []) sobject(row.incoming!).fields.set(k, { ...slot });
  fillInsertDefaults(at, rows);
  const failure = fire(ctx, d, kind, true, news, olds);
  if (failure) for (const row of rows) at.errors.set(row.index, [failure]);
};
