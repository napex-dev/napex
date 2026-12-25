import { describe, expect, it } from 'vitest';
import { newSObject, ref, sobjectOf, type SObjectDescribe } from '@napex/apex-model';
import { fakeHost } from '../../test/fake-host.ts';
import { loadFieldDefaults } from './new-record-defaults.ts';

const widget = {
  name: 'Widget__c',
  keyPrefix: 'a01',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Size__c', type: 'string', defaultValue: 'small' }, { name: 'Note__c', type: 'string' }],
} as unknown as SObjectDescribe;

describe('a new record with its defaults', () => {
  it('holds the fields that have one', () => {
    const { host } = fakeHost([widget]);
    const made = newSObject(widget);
    loadFieldDefaults(host, ref(made), null);
    const { fields } = sobjectOf(made)!;
    expect([...fields.values()].map((f) => [f.name, (f.value as { v: string }).v])).toEqual([['Size__c', 'small']]);
  });
});
