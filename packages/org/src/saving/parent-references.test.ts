import { findField, newSObject, ref, sobjectOf, string, decimal, Decimal, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { fakeHost } from '../../test/fake-host.ts';
import { save } from './order-of-execution/save.ts';
import type { SaveHost } from './save-host.ts';

const field = (name: string, type: string, extra: object = {}) => ({ name, label: name.replace('__c', ''), type, createable: true, updateable: true, nillable: true, custom: name.endsWith('__c'), ...extra });
const lookup = (name: string, extra: object = {}) => field(`${name}__c`, 'reference', { referenceTo: ['Keyed__c'], relationshipName: `${name}__r`, ...extra });
const keyed = { name: 'Keyed__c', keyPrefix: 'a01', fields: [field('Id', 'id'), field('Name', 'string', { nameField: true, idLookup: true }), field('Ext__c', 'string', { externalId: true }), field('Solo__c', 'string', { idLookup: true }), field('Num__c', 'double', { externalId: true })] } as unknown as SObjectDescribe;
const link = { name: 'Link__c', keyPrefix: 'a02', fields: [field('Id', 'id'), field('Ext__c', 'string', { externalId: true }), lookup('Need', { nillable: false }), lookup('Maybe'), lookup('Fixed', { updateable: false })] } as unknown as SObjectDescribe;

const record = (d: SObjectDescribe, values: Record<string, string>, parents: Record<string, ApexObject> = {}): ApexObject => {
  const made = newSObject(d);
  for (const [name, v] of Object.entries(values)) sobjectOf(made)!.fields.set(name.toLowerCase(), { name: findField(d, name)!.name, value: string(v) });
  for (const [name, parent] of Object.entries(parents)) sobjectOf(made)!.parents.set(name.toLowerCase(), { name, value: ref(parent) });
  return made;
};
const named = (values: Record<string, string>) => record(keyed, values);
const valueOf = (r: ApexObject, name: string): Value | undefined => sobjectOf(r)!.fields.get(name)?.value;

function org(): { host: SaveHost; seen: (Value | undefined)[]; ids: string[] } {
  const seen: (Value | undefined)[] = [];
  const { host } = fakeHost([keyed, link], { Link__c: ({ event, news }) => void (event === 'before insert' && seen.push(...news!.map((r) => valueOf(r, 'need__c')))) });
  const ids = save(host, { verb: 'insert', allOrNone: true, rows: [named({ Name: 'a', Ext__c: 'A' }), named({ Name: 'a', Ext__c: 'B' })] }).map((r) => r.id!);
  return { host, seen, ids };
}
const insert = (host: SaveHost, ...rows: ApexObject[]) => save(host, { verb: 'insert', allOrNone: false, rows });
const stored = (host: SaveHost, id: string, name: string) => host.run.store.records.get(id)!.fields.get(name)?.value;

describe('a lookup set through a parent record without an Id', () => {
  it('is saved and shown to the triggers, and the record of the caller keeps an empty lookup', () => {
    const { host, seen, ids } = org();
    const row = record(link, {}, { Need__r: named({ Ext__c: ' a ' }) });
    const [saved] = insert(host, row);
    expect(saved!.errors).toEqual([]);
    expect(stored(host, saved!.id!, 'need__c')).toMatchObject({ v: ids[0] });
    expect(seen).toMatchObject([{ v: ids[0] }]);
    expect(valueOf(row, 'need__c')).toBeUndefined();
    expect(valueOf(row, 'id')).toMatchObject({ v: saved!.id });
  });

  it.each([
    ['no such parent', { Ext__c: 'None' }, 'Foreign key external ID: none not found for field Ext__c in entity Keyed__c'],
    ['two such parents', { Name: 'a' }, 'Name: more than one record found for external id field: '],
    ['a unique field that is no external Id', { Solo__c: 'x' }, 'Field name provided, Solo__c is not an External ID or indexed field for Keyed__c'],
    ['two fields', { Ext__c: 'A', Name: 'a' }, 'More than 1 field provided in an external foreign key reference in entity: Keyed__c'],
    ['no field', {}, 'No fields provided in an external foreign key reference in entity: Keyed__c'],
  ])('refuses %s', (_, values, message) => {
    const { host } = org();
    expect(insert(host, record(link, {}, { Need__r: named(values as Record<string, string>) }))[0]!.errors[0]!.message).toContain(message);
  });

  it('is refused beside the Id of the lookup, and ignored when the parent record holds an Id', () => {
    const { host, ids } = org();
    const [both, held] = insert(host, record(link, { Need__c: ids[0]! }, { Need__r: named({ Ext__c: 'A' }) }), record(link, { Need__c: ids[0]! }, { Need__r: named({ Id: ids[1]!, Ext__c: 'B' }) }));
    expect(both!.errors[0]!.message).toBe('Cannot specify both an external ID reference Need__r and a salesforce id, Need__c');
    expect(stored(host, held!.id!, 'need__c')).toMatchObject({ v: ids[0] });
  });

  it('is ignored in an update of a lookup that cannot change', () => {
    const { host, ids } = org();
    const [saved] = insert(host, record(link, { Need__c: ids[0]!, Fixed__c: ids[0]! }));
    const [updated] = save(host, { verb: 'update', allOrNone: false, rows: [record(link, { Id: saved!.id! }, { Fixed__r: named({ Ext__c: 'none' }) })] });
    expect(updated!.errors).toEqual([]);
  });

  it('tells two long numbers apart', () => {
    const { host } = org();
    const numbered = (n: string) => {
      const made = named({});
      sobjectOf(made)!.fields.set('num__c', { name: 'Num__c', value: decimal(Decimal.parse(n)) });
      return made;
    };
    const ids = insert(host, numbered('100000000000000001'), numbered('100000000000000002')).map((r) => r.id);
    const [saved] = insert(host, record(link, {}, { Need__r: numbered('100000000000000002.0') }));
    expect(stored(host, saved!.id!, 'need__c')).toMatchObject({ v: ids[1] });
  });

  it('stops with a Gap when an upsert by key cannot find the parent of a lookup that cannot change', () => {
    const { host } = org();
    const row = record(link, { Ext__c: 'K' }, { Fixed__r: named({ Ext__c: 'none' }) });
    expect(() => save(host, { verb: 'upsert', allOrNone: false, rows: [row], matchOn: { sobject: 'Link__c', field: 'Ext__c' } })).toThrow('a lookup that cannot change');
  });

  it('refuses an upserted row before its key is matched, as not created', () => {
    const { host } = org();
    const row = (parent: string) => record(link, { Ext__c: 'K' }, { Need__r: named({ Ext__c: parent }) });
    const results = save(host, { verb: 'upsert', allOrNone: false, rows: [row('none'), row('A')], matchOn: { sobject: 'Link__c', field: 'Ext__c' } });
    expect(results.map((r) => [r.errors.length, r.created])).toEqual([[1, false], [0, true]]);
  });

  it('reports the parent whose value comes first in a Java hash map, and stops with a Gap where that does not decide', () => {
    const { host } = org();
    const two = (need: Record<string, string>, maybe: Record<string, string>) => insert(host, record(link, {}, { Need__r: named(need), Maybe__r: named(maybe) }))[0]!.errors[0]!.message;
    expect(two({ Ext__c: 'none' }, { Ext__c: 'nil' })).toContain('ID: nil not');
    expect(two({ Ext__c: 'nil' }, { Ext__c: 'none' })).toContain('ID: nil not');
    expect(() => two({ Ext__c: 'need' }, { Ext__c: 'maybe' })).toThrow('in an order no recording shows');
    expect(() => two({ Ext__c: 'nil' }, { Name: 'nil' })).toThrow('in an order no recording shows');
    expect(() => two({}, { Solo__c: 'x' })).toThrow('two parent records that name no parent');
  });
});
