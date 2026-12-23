// Order of execution: what the phases read and make of a row: its Id, the trigger copy of its fields, the stored fields, the Ids of new rows.

import { NotImplementedError, findField, getField, newSObject, sobjectOf, string, type ApexObject, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { unmadeFields } from '../auto-number.ts';
import { publishedId } from '../event-bus.ts';
import type { FillContext, StoredFields } from './stored-row.ts';
import { padToScale } from '../number-scale.ts';
import { dropSetupRows } from '../setup-rows.ts';
import type { OrgStore } from '../org-store.ts';
import { deleteWithRelations } from './delete-relations.ts';

export const sobject = (r: ApexObject) => sobjectOf(r)!;

/** A row's Id: an event has no Id field, its Id is the key the event bus gave it when it was published. */
export function idOf(r: ApexObject): string | null {
  const id = findField(sobject(r).describe, 'Id');
  if (!id) return publishedId(r);
  const v = id ? getField(sobject(r), id) : null;
  return v?.t === 'String' ? v.v : null;
}

/** The lowercase names of the fields a record sets itself. */
export function ownFields(r: ApexObject): ReadonlySet<string> {
  return new Set(sobject(r).fields.keys());
}

/** A record for a trigger: a new SObject with copies of the fields. */
export function record(d: SObjectDescribe, fields: Map<string, { name: string; value: Value }>, readOnly = false): ApexObject {
  const obj = newSObject(d);
  const s = sobject(obj);
  for (const [k, slot] of fields) s.fields.set(k, { ...slot });
  padToScale(d, s.fields);
  // A stored record without its auto number has one in the org.
  const id = s.fields.get('id')?.value;
  if (id?.t === 'String') {
    const unmade = unmadeFields(d, id.v, s.fields);
    if (unmade) s.unmade = unmade;
  }
  if (readOnly) s.readOnly = true;
  return obj;
}

/** The fields a row is stored with: its own, its Id, and what the org fills in its own way. The system fields (system-fields.ts) are the store's, applied when it stores them. */
export function savedFields(at: FillContext, fields: StoredFields): StoredFields {
  const { describe: d, id } = at;
  const out = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
  out.set('id', { name: findField(d, 'Id')!.name, value: string(id) });
  // A custom object's text Name left null is saved as the record's Id (case sobjects/121).
  const nameField = d.name.endsWith('__c') ? d.fields.find((f) => f.nameField && f.type === 'string' && !f.autoNumber) : undefined;
  if (nameField) {
    const held = out.get(nameField.name.toLowerCase());
    if (!held || held.value === null) out.set(nameField.name.toLowerCase(), { name: nameField.name, value: string(id) });
  }
  return out;
}

/** Puts a saved record's fields in the store's private copy of the held ones. */
export function replaceFields(held: StoredFields, fields: StoredFields): void {
  held.clear();
  for (const [k, slot] of fields) held.set(k, slot);
}

/** Deletes a record with what its delete takes along (delete-relations.ts; master-detail children, case dml/021); the setup rows of each go with it. */
export function remove(ctx: NativeContext, store: OrgStore, id: string): void {
  for (const gone of deleteWithRelations(ctx, store, id)) dropSetupRows(ctx, gone);
}

/** A new 18-character Id: the object's key prefix, `5B0`, a counter, and the case-safe suffix. */
export function nextId(ctx: NativeContext, store: OrgStore, d: SObjectDescribe): string {
  if (!d.keyPrefix) throw new NotImplementedError(`DML on ${d.name}, which the schema lacks (no key prefix)`, ctx.loc);
  return store.records.mint(d.keyPrefix);
}
