// Apex class access: whether the held sets let a user call a class, from Author Apex and the classAccesses of profiles and permission sets (docs/explanation/design/access.md, docs/explanation/design/preview.md).

import type { NativeContext } from '@napex/plugin-api';
import { SOURCE_PROFILE } from './access.ts';
import { flag, type Held } from './held-sets.ts';
import { rowsNamed } from './org-store.ts';
import { stringField as text } from './order-of-execution/stored-row.ts';

/** The Id of a top-level class by name, a library's as `ns.Name`. */
function classId(ctx: NativeContext, className: string): string | undefined {
  const [first, second] = className.toLowerCase().split('.') as [string, string?];
  const rows = rowsNamed(ctx, 'ApexClass');
  const named = (name: string, ns: string | null) => rows.find((r) => text(r, 'Name')?.toLowerCase() === name && (text(r, 'NamespacePrefix')?.toLowerCase() ?? null) === ns);
  return (named(first, null) ?? (second ? named(second, first) : undefined))?.id;
}

/**
 * Whether the user may call the class. Undefined when the run cannot know: the source does not hold the user's profile, and no held
 * set gives the class. Classes a class calls are not checked: only the one that is entered.
 */
export function reachesClass(ctx: NativeContext, held: Held, className: string): boolean | undefined {
  const { profile } = held;
  if (!profile || profile.name === 'System Administrator' || held.rows.some((s) => flag(s, 'PermissionsAuthorApex'))) return true;
  const id = classId(ctx, className);
  if (!id) return true;
  const listedBy = new Set(rowsNamed(ctx, 'SetupEntityAccess').flatMap((g) => (text(g, 'SetupEntityId') === id ? (text(g, 'ParentId') ?? []) : [])));
  if (held.routes.some((r) => listedBy.has(r.id) && !r.muting.some((m) => listedBy.has(m)))) return true;
  return rowsNamed(ctx, 'PermissionSet').some((s) => text(s, 'ProfileId') === profile.id && text(s, 'Description') === SOURCE_PROFILE) ? false : undefined;
}
