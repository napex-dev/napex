import { describe, expect, it } from 'vitest';
import { string, type SObjectDescribe } from '@napex/apex-model';
import { createOrgRun, entryKnowledge, noteEntries, type OrgRun, type StoredFields } from '../index.ts';
import { fakeOrgHost } from '../../../test/org-host.ts';

const shirt: SObjectDescribe = {
  name: 'Shirt__c',
  keyPrefix: 'a03',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Colours__c', type: 'multipicklist', picklist: [{ value: 'Red', label: 'Red', active: true }] }],
};
const host = () => fakeOrgHost({ objects: [shirt] });
const fields = (colours: string): StoredFields => new Map([['colours__c', { name: 'Colours__c', value: string(colours) }]]);
const knows = (run: OrgRun, entry: string) => entryKnowledge(run, shirt, shirt.fields[1]!)(entry);

describe('what the org knows of a value its picklist lacks', () => {
  it('knows a value a record of an earlier transaction still holds', () => {
    const run = createOrgRun(host());
    run.store.records.insert(shirt, fields('Plum'));
    expect(knows(run.carry(host()), 'plum')).toBe('known');
  });

  it('has no recording of a value an earlier transaction saved and no record holds', () => {
    const run = createOrgRun(host());
    noteEntries(run, shirt, fields('Plum'), 'saved');
    expect(knows(run, 'plum')).toBe('known');
    expect(knows(run.carry(host()), 'plum')).toBe('unrecorded');
  });

  it('has no recording of a value only a record deleted by an earlier transaction held', () => {
    const run = createOrgRun(host());
    run.store.records.delete(run.store.records.insert(shirt, fields('Plum')));
    expect(knows(run.carry(host()), 'plum')).toBe('unrecorded');
  });

  it('does not know a value nobody wrote', () => {
    expect(knows(createOrgRun(host()), 'plum')).toBe('unknown');
  });
});
