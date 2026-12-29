// The permission sets a user holds: the profile's own, the assigned ones and the members of an assigned group, each with what mutes it. The one implementation of group expansion (docs/explanation/design/project.md, docs/explanation/design/access.md).

import { lowerName } from '@napex/apex-model';
import { type OrgRun, rowsNamed, type StoredRecord, stringField as text } from '../../records/index.ts';

export interface Route {
  id: string;
  muting: readonly string[];
}

export interface Held {
  userId: string;
  profile: { id: string; name: string } | null;
  routes: readonly Route[];
  rows: readonly StoredRecord[];
}

export const flag = (r: StoredRecord, field: string): boolean => r.fields.get(lowerName(field))?.value?.v === true;

const MUTING_PREFIX = '0QM';

function componentsOf(run: OrgRun, group: string): { members: string[]; muting: string[] } {
  const ids = rowsNamed(run, 'PermissionSetGroupComponent').flatMap((c) => (text(c, 'PermissionSetGroupId') === group ? (text(c, 'PermissionSetId') ?? []) : []));
  return { members: ids.filter((id) => !id.startsWith(MUTING_PREFIX)), muting: ids.filter((id) => id.startsWith(MUTING_PREFIX)) };
}

export function heldBy(run: OrgRun, userId: string, assignments: readonly StoredRecord[] = rowsNamed(run, 'PermissionSetAssignment')): Held {
  const store = run.store;
  const user = store.records.get(userId);
  const profileRow = user && store.records.get(text(user, 'ProfileId') ?? '');
  const profile = profileRow ? { id: profileRow.id, name: text(profileRow, 'Name') ?? '' } : null;
  const sets = rowsNamed(run, 'PermissionSet');
  const direct = new Set<string>(profile ? sets.filter((s) => text(s, 'ProfileId') === profile.id).map((s) => s.id) : []);
  const groups = new Set<string>();
  for (const a of assignments) {
    if (text(a, 'AssigneeId') !== userId) continue;
    const set = text(a, 'PermissionSetId');
    const group = text(a, 'PermissionSetGroupId');
    if (set) direct.add(set);
    if (group) groups.add(group);
  }
  const routes: Route[] = [...direct].map((id) => ({ id, muting: [] }));
  for (const group of groups) {
    const { members, muting } = componentsOf(run, group);
    routes.push(...members.map((id) => ({ id, muting })));
  }
  const ids = new Set(routes.map((r) => r.id));
  return { userId, profile, routes, rows: sets.filter((s) => ids.has(s.id)) };
}
