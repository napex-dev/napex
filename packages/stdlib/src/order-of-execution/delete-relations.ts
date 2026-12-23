// Order of execution, what a delete does to the records that name the deleted one: the standard cascades, the cleared lookups and the delete a restricted relationship refuses (cases dml/472-475).

import { NotImplementedError, findField, type ChildRelationship, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { OrgStore, StoredRecord } from '../org-store.ts';
import type { RowError } from './types.ts';

/**
 * Lookups a merge or a conversion writes: what a delete of their target does to them is not recorded, so they keep their value.
 * A Group's RelatedId is the platform's own, and the setup rows go by it (setup-rows.ts).
 */
const KEPT = new Set(['MasterRecordId', 'ConvertedAccountId', 'ConvertedContactId', 'ConvertedOpportunityId', 'RelatedId']);

const idIn = (row: StoredRecord, key: string): string | null => {
  const v: Value | undefined = row.fields.get(key)?.value;
  return v?.t === 'String' ? v.v : null;
};

/** A field declared on Activity is listed under this one child of the parent and held by Task and Event (case tests/Tst_DeleteClearsLookups). */
const heldBy = (rel: ChildRelationship): ChildRelationship[] => (rel.childSObject === 'LookedUpFromActivity' ? ['Task', 'Event'].map((childSObject) => ({ ...rel, childSObject })) : [rel]);

/** The object's rows that name `id` through the relationship, with the field that does. */
function naming(ctx: NativeContext, store: OrgStore, rel: ChildRelationship, id: string, deleted: boolean) {
  // Most child relationships of a standard object have no row at all: those are never described.
  if (!store.records.holdsRows(rel.childSObject)) return undefined;
  const child = ctx.sobject(rel.childSObject);
  const field = child && findField(child, rel.field);
  if (!field) return undefined;
  const key = field.name.toLowerCase();
  return { field, key, rows: store.records.rowsOf(child, { deleted }).filter((row) => idIn(row, key) === id) };
}

/**
 * Deletes a record with what its delete takes along: master-detail children, the records of the standard cascades (an account's
 * contacts and opportunities), and so on down. No trigger runs for those. A lookup that named any of them is cleared.
 * Returns every Id deleted.
 */
export function deleteWithRelations(ctx: NativeContext, store: OrgStore, id: string): string[] {
  const gone = store.records.delete(id);
  for (let i = 0; i < gone.length; i++) {
    const held = store.records.get(gone[i]!)!;
    for (const rel of (held.describe.childRelationships ?? []).flatMap(heldBy)) {
      if (rel.restrictedDelete || (!rel.cascadeDelete && KEPT.has(rel.field))) continue;
      // A deleted record's lookup is cleared too (case dml/472); a cascade has nothing to do with a record already deleted.
      const found = naming(ctx, store, rel, held.id, !rel.cascadeDelete);
      if (!found) continue;
      for (const row of found.rows) {
        if (rel.cascadeDelete) gone.push(...store.records.delete(row.id, held.id));
        else if (found.field.nillable) store.records.unlink(row.id, found.key, held.id);
      }
    }
  }
  return gone;
}

/** The first live record that a restricted relationship of `id`, or of what its delete takes along, holds. */
function holderOf(ctx: NativeContext, store: OrgStore, d: SObjectDescribe, id: string): { child: string; field: string; rows: readonly StoredRecord[] } | undefined {
  for (const rel of d.childRelationships ?? []) {
    if (!rel.restrictedDelete && !rel.cascadeDelete) continue;
    const found = naming(ctx, store, rel, id, false);
    if (!found?.rows.length) continue;
    if (rel.restrictedDelete) return { child: rel.childSObject, field: rel.field, rows: found.rows };
    for (const row of found.rows) {
      const below = holderOf(ctx, store, row.describe, row.id);
      // A case of a contact alone, under the account that is deleted: how the org words that is not recorded.
      if (below) throw new NotImplementedError(`delete of a ${d.name} whose ${rel.childSObject} a ${below.child}.${below.field} names, which the org restricts`, ctx.loc);
    }
  }
  return undefined;
}

/** The refusal of a delete that a related record forbids, or null. It is made after the before delete triggers, which may remove that record (case dml/475). */
export function restrictedDeleteRefusal(ctx: NativeContext, store: OrgStore, id: string): RowError | null {
  const held = store.records.get(id);
  const holder = held && holderOf(ctx, store, held.describe, id);
  if (!holder) return null;
  const what = `delete of a ${held.describe.name} that a ${holder.child}.${holder.field} names, which the org restricts`;
  const number = holder.child === 'Case' && holder.rows.length === 1 ? idIn(holder.rows[0]!, 'casenumber') : null;
  const name = idIn(held, 'name') ?? idIn(held, 'lastname');
  if (number === null || name === null) throw new NotImplementedError(what, ctx.loc);
  return { code: 'DELETE_FAILED', message: `Your attempt to delete ${name} could not be completed because it is associated with the following cases.: ${number}\n`, fields: [] };
}
