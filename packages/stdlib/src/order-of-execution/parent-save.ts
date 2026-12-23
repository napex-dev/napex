// Order of execution, phase roll-ups and the parent save: a child's change that moves a parent's roll-up saves the parent (docs/explanation/design/saves.md, cases dml/150-154).

import { liveRows, type Phase } from './types.ts';

/**
 * The rows are stored and their after triggers ran: now the parents their change touches are saved (case dml/150), also
 * when other rows of the attempt failed (case dml/151). The parent save runs through the attempt, internally: no caller passes the baseline.
 */
export const parentSave: Phase = (at) => {
  const rows = liveRows(at).filter((r) => r.savedAs);
  if (!rows.length) return;
  const changes = rows.map((r) => ({ index: r.index, before: r.prior?.fields, after: r.kind === 'delete' ? undefined : at.store.records.get(r.savedAs!)!.fields }));
  for (const [index, errors] of at.saveParents(changes)) at.errors.set(index, errors);
};
