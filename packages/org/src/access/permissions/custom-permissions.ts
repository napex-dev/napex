// Custom permissions: whether the held sets grant one, from CustomPermission and SetupEntityAccess rows (docs/explanation/design/project.md, docs/explanation/design/access.md).

import type { Held } from './held-sets.ts';
import { type OrgRun, rowsNamed, type StoredRecord, stringField as text } from '../../records/index.ts';

const nameOf = (r: StoredRecord): string => {
  const ns = text(r, 'NamespacePrefix');
  return `${ns ? `${ns}__` : ''}${text(r, 'DeveloperName') ?? ''}`.toLowerCase();
};

export function grantsCustomPermission(run: OrgRun, held: Held, name: string): boolean {
  const ids = new Set(rowsNamed(run, 'CustomPermission').filter((p) => nameOf(p) === name.toLowerCase()).map((p) => p.id));
  if (!ids.size) return false;
  const listedBy = new Set(rowsNamed(run, 'SetupEntityAccess').flatMap((g) => (ids.has(text(g, 'SetupEntityId') ?? '') ? (text(g, 'ParentId') ?? []) : [])));
  return held.routes.some((r) => listedBy.has(r.id) && !r.muting.some((m) => listedBy.has(m)));
}
