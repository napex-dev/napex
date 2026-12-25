// Order of execution, phase roll-ups and the parent save: a child's change that moves a parent's roll-up saves the parent (docs/explanation/design/saves.md, cases dml/150-154).

import { liveRows, type Phase } from '../order-of-execution/types.ts';

export const parentSave: Phase = (at) => {
  const rows = liveRows(at).filter((r) => r.savedAs);
  if (!rows.length) return;
  const changes = rows.map((r) => ({ index: r.index, before: r.prior?.fields, after: r.kind === 'delete' ? undefined : at.store.records.get(r.savedAs!)!.fields }));
  for (const [index, errors] of at.saveParents(changes)) at.errors.set(index, errors);
};
