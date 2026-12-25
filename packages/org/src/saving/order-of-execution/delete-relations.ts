// Order of execution, what a delete does to the records that name the deleted one: the standard cascades, the cleared lookups and the delete a restricted relationship refuses (cases dml/472-475).

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, findField, type ChildRelationship, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { HeldStore, StoredRecord } from '../../records/index.ts';
import type { RowError } from './types.ts';

const KEPT = new Set(['MasterRecordId', 'ConvertedAccountId', 'ConvertedContactId', 'ConvertedOpportunityId', 'RelatedId']);

const idIn = (row: StoredRecord, key: string): string | null => {
  const v: Value | undefined = row.fields.get(key)?.value;
  return v?.t === 'String' ? v.v : null;
};

const heldBy = (rel: ChildRelationship): ChildRelationship[] => (rel.childSObject === 'LookedUpFromActivity' ? ['Task', 'Event'].map((childSObject) => ({ ...rel, childSObject })) : [rel]);

function naming(host: Pick<SaveHost, 'sobject'>, store: Pick<HeldStore, 'records'>, rel: ChildRelationship, id: string, deleted: boolean) {
  if (!store.records.holdsRows(rel.childSObject)) return undefined;
  const child = host.sobject(rel.childSObject);
  const field = child && findField(child, rel.field);
  if (!field) return undefined;
  const key = field.name.toLowerCase();
  return { field, key, rows: store.records.rowsOf(child, { deleted }).filter((row) => idIn(row, key) === id) };
}

export function deleteWithRelations(host: SaveHost, store: HeldStore, id: string): string[] {
  const gone = store.records.delete(id);
  for (let i = 0; i < gone.length; i++) {
    const held = store.records.get(gone[i]!)!;
    for (const rel of (held.describe.childRelationships ?? []).flatMap(heldBy)) {
      if (rel.restrictedDelete || (!rel.cascadeDelete && KEPT.has(rel.field))) continue;
      const found = naming(host, store, rel, held.id, !rel.cascadeDelete);
      if (!found) continue;
      for (const row of found.rows) {
        if (rel.cascadeDelete) gone.push(...store.records.delete(row.id, held.id));
        else if (found.field.nillable) store.records.unlink(row.id, found.key, held.id);
      }
    }
  }
  return gone;
}

function holderOf(host: Pick<SaveHost, 'sobject' | 'loc'>, store: Pick<HeldStore, 'records'>, d: SObjectDescribe, id: string): { child: string; field: string; rows: readonly StoredRecord[] } | undefined {
  for (const rel of d.childRelationships ?? []) {
    if (!rel.restrictedDelete && !rel.cascadeDelete) continue;
    const found = naming(host, store, rel, id, false);
    if (!found?.rows.length) continue;
    if (rel.restrictedDelete) return { child: rel.childSObject, field: rel.field, rows: found.rows };
    for (const row of found.rows) {
      const below = holderOf(host, store, row.describe, row.id);
      if (below) throw new NotImplementedError(`delete of a ${d.name} whose ${rel.childSObject} a ${below.child}.${below.field} names, which the org restricts`, host.loc);
    }
  }
  return undefined;
}

export function restrictedDeleteRefusal(host: Pick<SaveHost, 'sobject' | 'loc'>, store: Pick<HeldStore, 'records'>, id: string): RowError | null {
  const held = store.records.get(id);
  const holder = held && holderOf(host, store, held.describe, id);
  if (!holder) return null;
  const what = `delete of a ${held.describe.name} that a ${holder.child}.${holder.field} names, which the org restricts`;
  const number = holder.child === 'Case' && holder.rows.length === 1 ? idIn(holder.rows[0]!, 'casenumber') : null;
  const name = idIn(held, 'name') ?? idIn(held, 'lastname');
  if (number === null || name === null) throw new NotImplementedError(what, host.loc);
  return { code: 'DELETE_FAILED', message: `Your attempt to delete ${name} could not be completed because it is associated with the following cases.: ${number}\n`, fields: [] };
}
