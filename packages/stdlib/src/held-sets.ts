// The permission sets a user holds: the profile's own, the assigned ones and the members of an assigned group, each with what mutes it. The one implementation of group expansion (docs/explanation/design/project.md, docs/explanation/design/access.md).

import { lowerName, type NativeContext } from '@napex/plugin-api';
import { orgStore, rowsNamed, type StoredRecord } from './org-store.ts';
import { stringField as text } from './order-of-execution/stored-row.ts';

/** One way a set is held: the set, and the muting sets of the group it comes through. A set held several ways gives what any one of them leaves it (docs/explanation/design/access.md). */
export interface Route {
  id: string;
  muting: readonly string[];
}

export interface Held {
  userId: string;
  /** The user's profile, when the run has a record of the user and of the profile. */
  profile: { id: string; name: string } | null;
  routes: readonly Route[];
  /** The rows of the held sets, for the user permissions they grant. Muting a user permission has no effect (case tests/Tst_PermissionSetKinds). */
  rows: readonly StoredRecord[];
}

export const flag = (r: StoredRecord, field: string): boolean => r.fields.get(lowerName(field))?.value?.v === true;

/** The Id prefix of a muting permission set: a group lists it among its components, and what it lists is taken from the group's members (case tests/Tst_PermissionSetKinds). */
const MUTING_PREFIX = '0QM';

/** A group's member sets and its muting sets. */
function componentsOf(ctx: NativeContext, group: string): { members: string[]; muting: string[] } {
  const ids = rowsNamed(ctx, 'PermissionSetGroupComponent').flatMap((c) => (text(c, 'PermissionSetGroupId') === group ? (text(c, 'PermissionSetId') ?? []) : []));
  return { members: ids.filter((id) => !id.startsWith(MUTING_PREFIX)), muting: ids.filter((id) => id.startsWith(MUTING_PREFIX)) };
}

/** What the user holds, read from the rows as they are now: a caller keeps it for one operation at most. */
export function heldBy(ctx: NativeContext, userId: string): Held {
  const store = orgStore(ctx);
  const user = store.records.get(userId);
  const profileRow = user && store.records.get(text(user, 'ProfileId') ?? '');
  const profile = profileRow ? { id: profileRow.id, name: text(profileRow, 'Name') ?? '' } : null;
  const sets = rowsNamed(ctx, 'PermissionSet');
  const direct = new Set<string>(profile ? sets.filter((s) => text(s, 'ProfileId') === profile.id).map((s) => s.id) : []);
  const groups = new Set<string>();
  for (const a of rowsNamed(ctx, 'PermissionSetAssignment')) {
    if (text(a, 'AssigneeId') !== userId) continue;
    const set = text(a, 'PermissionSetId');
    const group = text(a, 'PermissionSetGroupId');
    if (set) direct.add(set);
    if (group) groups.add(group);
  }
  // The set a group owns is held like any other: its rows are already less what the group mutes (case tests/Tst_MutedAccess).
  const routes: Route[] = [...direct].map((id) => ({ id, muting: [] }));
  for (const group of groups) {
    const { members, muting } = componentsOf(ctx, group);
    routes.push(...members.map((id) => ({ id, muting })));
  }
  const ids = new Set(routes.map((r) => r.id));
  return { userId, profile, routes, rows: sets.filter((s) => ids.has(s.id)) };
}
