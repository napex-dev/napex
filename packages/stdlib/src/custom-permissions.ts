// Custom permissions: whether the held sets grant one, from CustomPermission and SetupEntityAccess rows (docs/explanation/design/project.md, docs/explanation/design/access.md).

import type { NativeContext } from '@napex/plugin-api';
import type { Held } from './held-sets.ts';
import { rowsNamed, type StoredRecord } from './org-store.ts';
import { stringField as text } from './order-of-execution/stored-row.ts';

/** The name the org knows a custom permission by: `DeveloperName`, with `Namespace__` in front for a packaged one. */
const nameOf = (r: StoredRecord): string => {
  const ns = text(r, 'NamespacePrefix');
  return `${ns ? `${ns}__` : ''}${text(r, 'DeveloperName') ?? ''}`.toLowerCase();
};

/**
 * Whether a held set grants the custom permission. A muting set lists what it mutes in rows of its own, like a set's grants, and
 * takes it from the members held only through its group (case tests/Tst_MutedAccess).
 */
export function grantsCustomPermission(ctx: NativeContext, held: Held, name: string): boolean {
  const ids = new Set(rowsNamed(ctx, 'CustomPermission').filter((p) => nameOf(p) === name.toLowerCase()).map((p) => p.id));
  if (!ids.size) return false;
  const listedBy = new Set(rowsNamed(ctx, 'SetupEntityAccess').flatMap((g) => (ids.has(text(g, 'SetupEntityId') ?? '') ? (text(g, 'ParentId') ?? []) : [])));
  return held.routes.some((r) => listedBy.has(r.id) && !r.muting.some((m) => listedBy.has(m)));
}
