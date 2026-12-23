import { NotImplementedError, findField, newSObject, sobjectOf, string, unreadSettings, type NativeContext, type RecordType, type SObjectDescribe } from '@napex/plugin-api';
import { describe, expect, it } from 'vitest';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { PHASES, planFor, resolve } from '../src/order-of-execution/index.ts';
import { fillInsertDefaults } from '../src/order-of-execution/default-fields.ts';
import type { Attempt, AttemptRow } from '../src/order-of-execution/types.ts';

// What conformance cannot reach of a new record's defaults: the record type a save plan gives a row, and the defaults that stay a Gap.

const field = (name: string, type: string, extra: object = {}) => ({ name, type, createable: true, nillable: true, ...extra }) as unknown as SObjectDescribe['fields'][number];
const recordTypeObject = { name: 'RecordType', fields: [field('Id', 'id'), field('Name', 'string'), field('DeveloperName', 'string')] } as SObjectDescribe;
const BUSINESS: RecordType = { developerName: 'Business', name: 'Business', id: '012000000000001AAA', active: true, default: true, picklistDefaults: { Tier__c: 'Low' } };
const PERSON: RecordType = { developerName: 'PersonAccount', name: 'Person', id: '012000000000002AAA', active: true, picklistDefaults: { Tier__c: 'High' } };
const values = (...names: string[]) => names.map((value) => ({ value, label: value, active: true }));

const objectWith = (...fields: SObjectDescribe['fields'][number][]) =>
  ({ name: 'Thing__c', fields: [field('Id', 'id'), field('RecordTypeId', 'reference', { referenceTo: ['RecordType'] }), ...fields], recordTypes: [BUSINESS, PERSON] }) as unknown as SObjectDescribe;
const tier = field('Tier__c', 'picklist', { picklist: values('Low', 'High') });
const typeName = field('TypeName__c', 'string', { length: 80, defaultValueFormula: '$RecordType.Name' });

const state = new Map<object, unknown>();
const ctx = nativeContext({
  objects: [recordTypeObject],
  runState: <T>(key: object, init: () => T): T => (state.has(key) || state.set(key, init()), state.get(key) as T),
  user: () => ({ timeZone: 'GMT', locale: 'en_US' }) as ReturnType<NativeContext['user']>,
});

function filled(d: SObjectDescribe, set: Record<string, string> = {}, planned?: string) {
  const incoming = newSObject(d);
  const { fields } = sobjectOf(incoming)!;
  for (const [k, v] of Object.entries(set)) fields.set(k.toLowerCase(), { name: findField(d, k)!.name, value: string(v) });
  const row = { index: 0, kind: 'insert', incoming, ...(planned && { filled: new Map([['recordtypeid', { name: 'RecordTypeId', value: string(planned) }]]) }) } as unknown as AttemptRow;
  const at = { ctx, describe: d, rows: [row] } as unknown as Attempt;
  const fill = () => fillInsertDefaults(at, [row]);
  fill();
  return { fill, fields, read: (name: string) => (fields.get(name.toLowerCase())?.value as { v: string } | null | undefined)?.v };
}

describe('the defaults of a new record', () => {
  it('are those of the record type the save plan gives the row, not of the running user\'s default', () => {
    const { read } = filled(objectWith(tier, typeName), {}, PERSON.id);
    expect([read('RecordTypeId'), read('Tier__c'), read('TypeName__c')]).toEqual([PERSON.id, 'High', 'Person']);
  });

  it('are filled once: a record type changed after that does not move them', () => {
    const { fill, fields, read } = filled(objectWith(tier, typeName));
    fields.set('recordtypeid', { name: 'RecordTypeId', value: string(PERSON.id!) });
    fields.delete('tier__c');
    fill();
    expect([read('Tier__c'), read('TypeName__c')]).toEqual([undefined, 'Business']);
  });

  it('that read a record type the schema does not list are a Gap', () => {
    expect(() => filled(objectWith(typeName), { RecordTypeId: '012000000000009AAA' })).toThrow(NotImplementedError);
  });

  it('of a multi-select picklist, or an unlisted value from another formula, are a Gap', () => {
    const multi = field('Many__c', 'multipicklist', { picklist: values('Business'), defaultValueFormula: '$RecordType.Name' });
    const other = field('Other__c', 'picklist', { picklist: values('Low'), defaultValueFormula: '"No" & "ne"' });
    expect(() => filled(objectWith(multi))).toThrow(NotImplementedError);
    expect(() => filled(objectWith(other))).toThrow(NotImplementedError);
  });

  it('of a person account are filled after its kind is known: the plan fills it before the before-save flows', () => {
    const phases = resolve(ctx, planFor(ctx, 'Account', 'insert'), { ...unreadSettings(), personAccounts: true });
    const plain = resolve(ctx, planFor(ctx, 'Account', 'insert'), { ...unreadSettings(), personAccounts: false });
    expect(phases.indexOf(PHASES.beforeSaveFlows)).toBe(plain.indexOf(PHASES.beforeSaveFlows) + 1);
  });
});
