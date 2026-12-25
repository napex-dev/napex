// Order of execution, phase before triggers: the fields the platform fills before them, and the object's before triggers.

import { checkTriggerSetAddresses } from '../checks/trigger-set-address.ts';
import { showRollups } from '../parents/parent-rollups.ts';
import { fire } from '../order-of-execution/fire.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { liveRows, type Phase } from '../order-of-execution/types.ts';

export const beforeTriggers: Phase = (at) => {
  const rows = liveRows(at);
  if (!rows.length) return;
  const { host, store, describe: d, parentBaseline } = at;
  const kind = rows[0]!.kind;
  if (kind === 'undelete') return;
  const olds = kind === 'insert' ? null : rows.map((r) => r.outgoing!);
  const news = kind === 'delete' ? null : rows.map((r) => r.incoming!);
  showRollups(host, store, d, olds, parentBaseline);
  showRollups(host, store, d, news, kind === 'insert' ? 'no children' : undefined);
  if (news) for (const row of rows) for (const [k, slot] of row.filled ?? []) sobject(row.incoming!).fields.set(k, { ...slot });
  const set = news && checkTriggerSetAddresses(at, rows);
  const failure = fire(host, d, kind, true, news, olds);
  if (failure) for (const row of rows) at.errors.set(row.index, [failure]);
  else set?.();
};
