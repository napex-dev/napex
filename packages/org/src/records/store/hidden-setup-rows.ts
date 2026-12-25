// The setup rows the org keeps beside the ones DML saves, on the delete and read side: a role's groups and a group's memberships go with it, and a query lists only some of them (cases sobjects/104, 101, 106, 107). The save side is objects/setup-objects.ts.

import type { Query, QueryCondition } from '@napex/apex-model';
import { rowsNamed, type StoredRecord } from './held-store.ts';
import type { OrgRun } from '../run/run-state.ts';
import { stringField as text } from './stored-row.ts';

export function dropSetupRows(run: OrgRun, id: string): void {
  const store = run.store.records;
  const kind = store.get(id)?.describe.name;
  if (kind === 'Group') {
    for (const m of [...rowsNamed(run, 'GroupMember')]) if (text(m, 'GroupId') === id) store.purge(m.id);
    return;
  }
  if (kind !== 'UserRole') return;
  const groups = rowsNamed(run, 'Group').filter((g) => text(g, 'RelatedId') === id).map((g) => g.id);
  for (const m of [...rowsNamed(run, 'GroupMember')]) {
    if (groups.includes(text(m, 'GroupId') ?? '') || groups.includes(text(m, 'UserOrGroupId') ?? '')) store.purge(m.id);
  }
  for (const gid of groups) store.purge(gid);
}

const namesType = (c: QueryCondition): boolean =>
  c.kind === 'compare' ? c.path.length === 1 && c.path[0]!.toLowerCase() === 'type' : c.kind === 'not' ? namesType(c.item) : c.items.some(namesType);

export function hiddenFromQuery(r: StoredRecord, q: Query): boolean {
  return r.describe.name === 'Group' && text(r, 'Type') === 'RoleAndSubordinates' && !(q.where && namesType(q.where));
}
