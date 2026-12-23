// The setup rows the org keeps beside the ones DML saves, on the delete and read side: a role's groups and a group's memberships go with it, and a query lists only some of them (cases sobjects/104, 101, 106, 107). The save side is platform/setup-rows.ts.

import type { NativeContext, Query, QueryCondition } from '@napex/plugin-api';
import { orgStore, rowsNamed, type StoredRecord } from './org-store.ts';
import { stringField as text } from './order-of-execution/stored-row.ts';


/** A role is deleted: its groups, and the memberships that name them, go with it for good (case sobjects/104). A group is deleted: its memberships go (case order/011). */
export function dropSetupRows(ctx: NativeContext, id: string): void {
  const store = orgStore(ctx).records;
  const kind = store.get(id)?.describe.name;
  if (kind === 'Group') {
    for (const m of [...rowsNamed(ctx, 'GroupMember')]) if (text(m, 'GroupId') === id) store.purge(m.id);
    return;
  }
  if (kind !== 'UserRole') return;
  const groups = rowsNamed(ctx, 'Group').filter((g) => text(g, 'RelatedId') === id).map((g) => g.id);
  // A copy: the loop purges the rows it iterates.
  for (const m of [...rowsNamed(ctx, 'GroupMember')]) {
    if (groups.includes(text(m, 'GroupId') ?? '') || groups.includes(text(m, 'UserOrGroupId') ?? '')) store.purge(m.id);
  }
  for (const gid of groups) store.purge(gid);
}

const namesType = (c: QueryCondition): boolean =>
  c.kind === 'compare' ? c.path.length === 1 && c.path[0]!.toLowerCase() === 'type' : c.kind === 'not' ? namesType(c.item) : c.items.some(namesType);

/**
 * A query for Groups lists the RoleAndSubordinates groups only when its WHERE names the Type: the org's unfiltered
 * counts hold the Role and RoleAndSubordinatesInternal groups of a role (cases sobjects/101, 106, 107).
 */
export function hiddenFromQuery(r: StoredRecord, q: Query): boolean {
  return r.describe.name === 'Group' && text(r, 'Type') === 'RoleAndSubordinates' && !(q.where && namesType(q.where));
}
