// Order of execution, flow recursion: the records whose saves are under way, so a save nested in one of them does not run its after-save flows again (cases dml/190-198, 545-547).

import type { SaveHost } from '../save-host.ts';
import { type Saving } from '../../records/index.ts';

export function whileSaving(host: SaveHost, saving: Saving, run: () => void): void {
  const stack = host.run.saves.underWay;
  stack.push(saving);
  try {
    run();
  } finally {
    stack.pop();
    for (const outer of stack) for (const id of savedIds(saving)) (outer.resaved ??= new Set()).add(id);
  }
}

const savedIds = (saving: Saving): string[] => saving.rows.flatMap((r) => (r.savedAs ? [r.savedAs] : []));

export function savedByAnOuterSave(host: SaveHost, saving: Saving): Set<string> {
  return new Set(host.run.saves.underWay.flatMap((outer) => (outer === saving ? [] : savedIds(outer))));
}
