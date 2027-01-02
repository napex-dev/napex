// JSON.deserialize of numbers and Ids that the type cannot hold, in the shapes no case records together.

import { expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const area: SObjectDescribe = { name: 'Area__c', keyPrefix: 'a02', fields: [{ name: 'Id', type: 'id' }, { name: 'Size__c', type: 'int', createable: true, nillable: true }] };
const site: SObjectDescribe = {
  name: 'Site__c',
  keyPrefix: 'a01',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Size__c', type: 'int', createable: true, nillable: true },
    { name: 'Area__c', type: 'reference', relationshipName: 'Area__r', referenceTo: ['Area__c'], createable: true, nillable: true },
  ],
};
const visit: SObjectDescribe = {
  name: 'Visit__c',
  keyPrefix: 'a03',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Place__c', type: 'reference', relationshipName: 'Place__r', referenceTo: ['Site__c', 'Area__c'], createable: true, nillable: true }],
};

const run = (code: string) => JSON.stringify(orgRuntime({ objects: [area, site, visit] }).runAnonymous(code));

it('refuses a number past Integer in a field of a record, and wraps it when the record is read as an SObject', () => {
  expect(run(`JSON.deserialize('{"Size__c":2147483648}', Site__c.class);`)).toContain('Cannot deserialize instance of int from VALUE_NUMBER_INT value 2147483648');
  expect(run(`System.debug(((SObject) JSON.deserialize('{"attributes":{"type":"Site__c"},"Size__c":2147483648}', SObject.class)).get('Size__c'));`)).toContain('-2147483648');
});

it('stops at text in an Integer field of a parent of a polymorphic parent', () => {
  const json = '{"Place__r":{"attributes":{"type":"Site__c"},"Area__r":{"Size__c":"abc"}}}';
  expect(run(`JSON.deserialize('${json}', Visit__c.class);`)).toContain('JSON.deserialize of abc into Size__c');
});

it('counts a deserialized Id as the same key as the Id of 18 characters', () => {
  expect(run(`Id made = (Id) JSON.deserialize('"a01000000000001"', Id.class); Id whole = 'a01000000000001AAA'; System.debug(made + ' ' + new Set<Id>{ made, whole }.size());`)).toContain('a01000000000001 1');
});
