import { describe, expect, it } from 'vitest';
import type { LookupFilterItem, SObjectDescribe, SeedRecord } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const LOCAL = '012000000000001AAA';
const OTHER = '012000000000002AAA';
const FOREIGN = '012ZZ0000000009AAA';
const PEER = 'a01000000000001AAA';

const text = (name: string, v: string) => ({ name, value: { t: 'String', v } as never });
const row = (sobject: string, id: string, ...fields: ReturnType<typeof text>[]): SeedRecord => ({ sobject, id, fields: [text('Id', id), ...fields] });

const recordType: SObjectDescribe = { name: 'RecordType', keyPrefix: '012', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string' }] };
const peer: SObjectDescribe = {
  name: 'Peer__c',
  keyPrefix: 'a01',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'RecordTypeId', type: 'reference', referenceTo: ['RecordType'], relationshipName: 'RecordType' },
  ],
};

const picking = (item: LookupFilterItem): SObjectDescribe => ({
  name: 'Pick__c',
  keyPrefix: 'a02',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Peer__c', type: 'reference', referenceTo: ['Peer__c'], relationshipName: 'Peer__r', custom: true, createable: true, updateable: true, lookupFilter: { items: [item] } },
  ],
});

function save(item: LookupFilterItem, typeOfPeer: string) {
  const setupData = [row('RecordType', LOCAL, text('Name', 'Gold')), row('RecordType', OTHER, text('Name', 'Tin')), row('Peer__c', PEER, text('RecordTypeId', typeOfPeer))];
  const runtime = orgRuntime({ objects: [recordType, peer, picking(item)], setupData });
  runtime.loadClass(`@IsTest(SeeAllData=true) private class T { @IsTest static void t() { System.debug(Database.insert(new Pick__c(Peer__c = '${PEER}'), false).isSuccess()); insert new Pick__c(Peer__c = '${PEER}'); } }`, 'T.cls');
  const method = runtime.runTests('T').methods[0]!;
  return method.notImplemented ?? method.outcome;
}

describe('a lookup filter item that names a record type of another org', () => {
  it('is met or refused where the project can tell', () => {
    expect(save({ field: 'Peer__c.RecordTypeId', operation: 'equals', value: LOCAL }, LOCAL)).toBe('Pass');
    expect(save({ field: 'Peer__c.RecordTypeId', operation: 'equals', value: LOCAL }, OTHER)).toBe('Fail');
    expect(save({ field: 'Peer__c.RecordTypeId', operation: 'equals', value: FOREIGN }, FOREIGN)).toBe('Pass');
  });

  it('stops with a Gap where the Id cannot be told apart from a record type of the project', () => {
    expect(save({ field: 'Peer__c.RecordTypeId', operation: 'equals', value: FOREIGN }, LOCAL)).toContain('record type Id of another org');
    expect(save({ field: 'Peer__c.RecordTypeId', operation: 'notEqual', value: FOREIGN }, LOCAL)).toContain('record type Id of another org');
  });

  it('stops with a Gap where the record type of the picked record is not in the project', () => {
    expect(save({ field: 'Peer__c.RecordType.Name', operation: 'equals', value: 'Gold' }, FOREIGN)).toContain('record type Id of another org');
    expect(save({ field: 'Peer__c.RecordTypeId', operation: 'equals', value: 'Gold' }, FOREIGN)).toContain('record type Id of another org');
  });
});
