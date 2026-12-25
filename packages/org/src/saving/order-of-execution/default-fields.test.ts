import { NotImplementedError, findField, newSObject, sobjectOf, string, unreadSettings, type RecordType, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { PHASES } from '../phases/index.ts';
import { planFor, resolve } from './choose-plan.ts';
import { fillInsertDefaults } from './default-fields.ts';
import type { Attempt, AttemptRow } from './types.ts';
import { fakeHost } from '../../../test/fake-host.ts';

const field = (name: string, type: string, extra: object = {}) => ({ name, type, createable: true, nillable: true, ...extra }) as unknown as SObjectDescribe['fields'][number];
const recordTypeObject = { name: 'RecordType', fields: [field('Id', 'id'), field('Name', 'string'), field('DeveloperName', 'string')] } as SObjectDescribe;
const BUSINESS: RecordType = { developerName: 'Business', name: 'Business', id: '012000000000001AAA', active: true, default: true, picklistDefaults: { Tier__c: 'Low' } };
const PERSON: RecordType = { developerName: 'PersonAccount', name: 'Person', id: '012000000000002AAA', active: true, picklistDefaults: { Tier__c: 'High' } };
const values = (...names: string[]) => names.map((value) => ({ value, label: value, active: true }));

const objectWith = (...fields: SObjectDescribe['fields'][number][]) =>
  ({ name: 'Thing__c', fields: [field('Id', 'id'), field('RecordTypeId', 'reference', { referenceTo: ['RecordType'] }), ...fields], recordTypes: [BUSINESS, PERSON] }) as unknown as SObjectDescribe;
const tier = field('Tier__c', 'picklist', { picklist: values('Low', 'High') });
const typeName = field('TypeName__c', 'string', { length: 80, defaultValueFormula: '$RecordType.Name' });

const { host } = fakeHost([recordTypeObject]);

function filled(d: SObjectDescribe, set: Record<string, string> = {}, planned?: string) {
  const incoming = newSObject(d);
  const { fields } = sobjectOf(incoming)!;
  for (const [k, v] of Object.entries(set)) fields.set(k.toLowerCase(), { name: findField(d, k)!.name, value: string(v) });
  const row = { index: 0, kind: 'insert', incoming, ...(planned && { filled: new Map([['recordtypeid', { name: 'RecordTypeId', value: string(planned) }]]) }) } as unknown as AttemptRow;
  const at = { host, describe: d, rows: [row] } as unknown as Attempt;
  fillInsertDefaults(at, [row]);
  return { read: (name: string) => (fields.get(name.toLowerCase())?.value as { v: string } | null | undefined)?.v };
}

describe('the defaults of a new record', () => {
  it('are those of the record type the save plan gives the row, not of the running user\'s default', () => {
    const { read } = filled(objectWith(tier, typeName), {}, PERSON.id);
    expect([read('RecordTypeId'), read('Tier__c'), read('TypeName__c')]).toEqual([PERSON.id, 'High', 'Person']);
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
    const phases = resolve(host, planFor(host, 'Account', 'insert'), { ...unreadSettings(), personAccounts: true }).map((s) => s.run);
    const plain = resolve(host, planFor(host, 'Account', 'insert'), { ...unreadSettings(), personAccounts: false }).map((s) => s.run);
    expect(phases.indexOf(PHASES.beforeSaveFlows)).toBe(plain.indexOf(PHASES.beforeSaveFlows) + 1);
  });
});
