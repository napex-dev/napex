// Order of execution: what the phases read and make of a row: its Id, the trigger copy of its fields, the stored fields, the Ids of new rows.

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, findField, getField, isIdText, newSObject, setField, sobjectOf, string, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { unmadeFields, padToScale, dropSetupRows, unheldFields } from '../../records/index.ts';
import { publishedId } from '../platform-events/event-bus.ts';
import type { StoredFields, HeldStore } from '../../records/index.ts';
import { deleteWithRelations } from './delete-relations.ts';

export interface DeriveContext {
  host: SaveHost;
  store: HeldStore;
  describe: SObjectDescribe;
  insert: boolean;
  set: ReadonlySet<string>;
}

export interface FillContext extends DeriveContext {
  id: string;
  now: Value;
  makeId: (d: SObjectDescribe) => string;
}

export const sobject = (r: ApexObject) => sobjectOf(r)!;

export function idOf(r: ApexObject): string | null {
  const id = findField(sobject(r).describe, 'Id');
  if (!id) return publishedId(r);
  const v = id ? getField(sobject(r), id) : null;
  if (v?.t !== 'String') return null;
  if (!isIdText(v.v)) throw new NotImplementedError('a DML statement on a record whose Id was put as a text that is no Id');
  return v.v;
}

export function ownFields(r: ApexObject): ReadonlySet<string> {
  return new Set(sobject(r).fields.keys());
}

export function record(d: SObjectDescribe, fields: Map<string, { name: string; value: Value }>, readOnly = false): ApexObject {
  const obj = newSObject(d);
  const s = sobject(obj);
  for (const [k, slot] of fields) s.fields.set(k, { ...slot });
  padToScale(d, s.fields);
  const id = s.fields.get('id')?.value;
  const made = id?.t === 'String' ? unmadeFields(d, id.v, s.fields) : undefined;
  const unheld = unheldFields(d, s.fields);
  for (const [key] of unheld) s.fields.delete(key);
  if (made || unheld.length) s.unmade = new Map([...(made ?? []), ...unheld]);
  if (readOnly) s.readOnly = true;
  return obj;
}

const FROM_ID = new WeakSet<object>();

export const isFromId = (r: ApexObject): boolean => FROM_ID.has(r);

export function recordFromId(describe: SObjectDescribe, id: Value): ApexObject {
  const made = newSObject(describe);
  FROM_ID.add(made);
  setField(made.native as never, findField(describe, 'Id')!, id);
  return made;
}

export function savedFields(at: FillContext, fields: StoredFields): StoredFields {
  const { describe: d, id } = at;
  const out = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
  out.set('id', { name: findField(d, 'Id')!.name, value: string(id) });
  const nameField = d.name.endsWith('__c') ? d.fields.find((f) => f.nameField && f.type === 'string' && !f.autoNumber) : undefined;
  if (nameField) {
    const held = out.get(nameField.name.toLowerCase());
    if (!held || held.value === null) out.set(nameField.name.toLowerCase(), { name: nameField.name, value: string(id.slice(0, 15)) });
  }
  return out;
}

export function replaceFields(held: StoredFields, fields: StoredFields): void {
  held.clear();
  for (const [k, slot] of fields) held.set(k, slot);
}

export function remove(host: SaveHost, store: HeldStore, id: string): void {
  for (const gone of deleteWithRelations(host, store, id)) dropSetupRows(host.run, gone);
}

export function nextId(host: SaveHost, store: HeldStore, d: SObjectDescribe): string {
  if (!d.keyPrefix) throw new NotImplementedError(`DML on ${d.name}, which the schema lacks (no key prefix)`, host.loc, 'project-data');
  return store.records.mint(d.keyPrefix);
}
