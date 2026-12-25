// Apex class access: whether the held sets let a user call a class, from Author Apex and the classAccesses of profiles and permission sets (docs/explanation/design/access.md, docs/explanation/design/preview.md).

import { SOURCE_PROFILE } from './object-and-field-access.ts';
import { flag, type Held } from './held-sets.ts';
import { type OrgRun, rowsNamed, stringField as text } from '../../records/index.ts';

function classId(run: OrgRun, className: string): string | undefined {
  const [first, second] = className.toLowerCase().split('..') as [string, string?];
  const rows = rowsNamed(run, 'ApexClass');
  const named = (name: string, ns: string | null) => rows.find((r) => text(r, 'Name')?.toLowerCase() === name && (text(r, 'NamespacePrefix')?.toLowerCase() ?? null) === ns);
  return (named(first, null) ?? (second ? named(second, first) : undefined))?.id;
}

export function reachesClass(run: OrgRun, held: Held, className: string): boolean | undefined {
  const { profile } = held;
  if (!profile || profile.name === 'System Administrator' || held.rows.some((s) => flag(s, 'PermissionsAuthorApex'))) return true;
  const id = classId(run, className);
  if (!id) return true;
  const listedBy = new Set(rowsNamed(run, 'SetupEntityAccess').flatMap((g) => (text(g, 'SetupEntityId') === id ? (text(g, 'ParentId') ?? []) : [])));
  if (held.routes.some((r) => listedBy.has(r.id) && !r.muting.some((m) => listedBy.has(m)))) return true;
  return rowsNamed(run, 'PermissionSet').some((s) => text(s, 'ProfileId') === profile.id && text(s, 'Description') === SOURCE_PROFILE) ? false : undefined;
}
