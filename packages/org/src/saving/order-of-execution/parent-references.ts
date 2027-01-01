// Order of execution, parent references: a lookup set through a parent record that has no Id (`Parent__r = new Parent__c(Ext__c = 'x')`), which a save resolves by that one field before any trigger, or refuses (cases dml/1224-1232).

import type { SaveHost } from '../save-host.ts';
import { accessView } from '../../access/index.ts';
import { NotImplementedError, findField, findRelationship, javaHashOrder, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectDescribe, type Slot, type Value } from '@napex/apex-model';
import { sobject } from './rows.ts';
import type { RowError, TriggerOp } from './types.ts';

interface Reference {
  lookup: FieldDescribe;
  key: ParentKey;
  value: string;
}

interface ParentKey {
  parent: SObjectDescribe;
  field: FieldDescribe;
  held: Map<string, string[]>;
  asked: Set<string>;
}

interface ReferringRow {
  index: number;
  record: ApexObject;
  kind: TriggerOp | 'upsert by key';
}

export interface ResolvedParents {
  refused: Map<number, RowError>;
  lookups: Map<number, Slot[]>;
}

const invalid = (message: string): RowError => ({ code: 'INVALID_FIELD', message, fields: [] });

const isParentKey = (f: FieldDescribe): boolean => f.type !== 'id' && !!(f.custom ? f.externalId : f.idLookup);

function keyText(host: SaveHost, f: FieldDescribe, value: Value): string {
  if (value?.t !== 'String') return host.textOf(value);
  if (f.nameField) return value.v;
  return f.caseSensitive ? value.v.trim() : value.v.trim().toLowerCase();
}

const matchText = (f: FieldDescribe, text: string): string => (f.type === 'double' && text.includes('.') ? text.replace(/\.?0+$/, '') : text);

class ParentKeys {
  private readonly keys = new Map<string, ParentKey>();
  private readonly host: SaveHost;

  constructor(host: SaveHost) {
    this.host = host;
  }

  of(parent: SObjectDescribe, field: FieldDescribe): ParentKey {
    const name = `${parent.name}.${field.name}`;
    let key = this.keys.get(name);
    if (!key) this.keys.set(name, (key = { parent, field, held: this.heldBy(parent, field), asked: new Set() }));
    return key;
  }

  private heldBy(parent: SObjectDescribe, field: FieldDescribe): Map<string, string[]> {
    const held = new Map<string, string[]>();
    for (const r of this.host.run.store.records.rowsOf(parent)) {
      const value = r.fields.get(field.name.toLowerCase())?.value ?? null;
      if (value === null) continue;
      const text = matchText(field, keyText(this.host, field, value));
      held.set(text, [...(held.get(text) ?? []), r.id]);
    }
    return held;
  }
}

function referenceOf(host: SaveHost, keys: ParentKeys, given: ApexObject, lookup: FieldDescribe, relationship: string, parent: ApexObject): Reference | RowError {
  if (sobject(given).fields.has(lookup.name.toLowerCase())) return invalid(`Cannot specify both an external ID reference ${relationship} and a salesforce id, ${lookup.name}`);
  const { describe, fields, parents } = sobject(parent);
  const named = [...fields.values(), ...parents.values()];
  if (!named.length) return invalid(`No fields provided in an external foreign key reference in entity: ${describe.name}`);
  if (named.length > 1) return invalid(`More than 1 field provided in an external foreign key reference in entity: ${describe.name}`);
  const { name, value } = named[0]!;
  const field = findField(describe, name);
  if (!field) return invalid(`Field name provided, ${name}, is not field for ${describe.name}`);
  if (!isParentKey(field)) return invalid(`Field name provided, ${field.name} is not an External ID or indexed field for ${describe.name}`);
  if (value === null) return { code: 'MISSING_ARGUMENT', message: `${field.name} not specified`, fields: [] };
  const key = keys.of(describe, field);
  const text = keyText(host, field, value);
  key.asked.add(text);
  return { lookup, key, value: text };
}

const isReference = (r: Reference | RowError): r is Reference => 'lookup' in r;

const holders = ({ key, value }: Reference): string[] => key.held.get(matchText(key.field, value)) ?? [];

function refuseHidden(host: SaveHost, describe: SObjectDescribe, reference: Reference): void {
  const { lookup, key } = reference;
  const view = accessView(host.run, host.caller);
  const found = holders(reference).map((id) => host.run.store.records.get(id)!);
  const hidden = view.readable(key.parent, found).length < found.length || (view.enforcedOnSave() && (!view.canField(key.parent, key.field, 'read') || !view.canField(describe, lookup, 'edit')));
  if (hidden) throw new NotImplementedError('a lookup set through a parent, a key or a lookup field the running user has no access to', host.loc);
}

function unresolved(reference: Reference): RowError {
  const { parent, field } = reference.key;
  const ids = holders(reference);
  if (!ids.length) return invalid(`Foreign key external ID: ${reference.value} not found for field ${field.name} in entity ${parent.name}`);
  return { code: 'DUPLICATE_EXTERNAL_ID', message: `${field.label}: more than one record found for external id field: [${ids.join(', ')}]`, fields: [field.name] };
}

function reported(host: SaveHost, failed: Reference[]): Reference {
  const { key } = failed[0]!;
  const undecided = () => new NotImplementedError('a save of a record that names two parents it cannot find, in an order no recording shows', host.loc);
  if (failed.some((r) => r.key !== key)) throw undecided();
  const values = new Set(failed.map((r) => r.value));
  if (values.size === 1) return failed[0]!;
  const asked = [...key.asked];
  const first = javaHashOrder(asked).find((v) => values.has(v));
  const inAnyOrder = first === javaHashOrder(asked.reverse()).find((v) => values.has(v));
  if (key.field.type === 'double' || !inAnyOrder) throw undecided();
  return failed.find((r) => r.value === first)!;
}

export function resolveParents(host: SaveHost, rows: readonly ReferringRow[]): ResolvedParents {
  const keys = new ParentKeys(host);
  const refused = new Map<number, RowError>();
  const references = new Map<number, Reference[]>();
  for (const { index, record, kind } of rows) {
    const { describe, parents } = sobject(record);
    const named = [...parents.values()].flatMap(({ name, value }) => {
      const lookup = findRelationship(describe, name);
      if (value?.t !== 'Ref' || !lookup || (sobjectOf(value.v)?.fields.get('id')?.value ?? null) !== null) return [];
      if (kind === 'update' && !lookup.updateable) return [];
      const reference = referenceOf(host, keys, record, lookup, name, value.v);
      if (isReference(reference)) refuseHidden(host, describe, reference);
      if (kind === 'upsert by key' && !lookup.updateable && !(isReference(reference) && holders(reference).length === 1)) throw new NotImplementedError('an upsert by a key with a parent it cannot find for a lookup that cannot change', host.loc);
      return [reference];
    });
    const malformed = named.filter((r): r is RowError => !isReference(r));
    if (malformed.length > 1) throw new NotImplementedError('a save of a record with two parent records that name no parent', host.loc);
    if (malformed.length) refused.set(index, malformed[0]!);
    else if (named.length) references.set(index, named.filter(isReference));
  }
  const lookups = new Map<number, Slot[]>();
  for (const [index, named] of references) {
    const failed = named.filter((r) => holders(r).length !== 1);
    if (failed.length) refused.set(index, unresolved(reported(host, failed)));
    else lookups.set(index, named.map((r) => ({ name: r.lookup.name, value: string(holders(r)[0]!) })));
  }
  return { refused, lookups };
}

export function withLookups(record: ApexObject, lookups: readonly Slot[]): ApexObject {
  const s = sobject(record);
  return { ...record, native: { ...s, fields: new Map([...s.fields, ...lookups.map((slot): [string, Slot] => [slot.name.toLowerCase(), slot])]) } };
}
