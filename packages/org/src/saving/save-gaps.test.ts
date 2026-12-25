import { describe, expect, it } from 'vitest';
import type { FieldDescribe, SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const Id: FieldDescribe = { name: 'Id', type: 'id' };
const lookup = (name: string, referenceTo: string[]): FieldDescribe => ({ name, type: 'reference', referenceTo, createable: true, nillable: true });
const person: SObjectDescribe = {
  name: 'Lead',
  keyPrefix: '00Q',
  fields: [
    Id,
    { name: 'Name', type: 'string', nameField: true },
    { name: 'LastName', type: 'string', createable: true, nillable: true },
    { name: 'MiddleName', type: 'string', createable: true, nillable: true },
    lookup('Unlisted__c', []),
    lookup('Order__c', ['Order']),
  ],
};
const order: SObjectDescribe = { name: 'Order', keyPrefix: '801', fields: [Id] };

const run = (script: string) => orgRuntime({ objects: [person, order] }).runAnonymous(script);

describe('the Name of a Lead with name parts no recording shows', () => {
  it('stops with a gap', () => {
    expect(run(`insert new Lead(LastName = 'a', MiddleName = 'b'); System.debug([SELECT Name FROM Lead].Name);`).notImplemented).toMatch(/the Name of a Lead with a MiddleName/);
  });

  it('is read for a lead without them', () => {
    expect(run(`insert new Lead(LastName = 'a'); System.debug([SELECT Name FROM Lead].Name);`).notImplemented).toBeNull();
  });
});

describe('a lookup to a record that is not there', () => {
  it('stops with a gap for an object no recording covers', () => {
    expect(run(`insert new Lead(LastName = 'a', Order__c = '801000000000001AAA');`).notImplemented).toMatch(/lookup Order__c set to a Order record that is not there/);
  });

  it('stops with a gap for a lookup whose targets the schema does not list', () => {
    expect(run(`insert new Lead(LastName = 'a', Unlisted__c = '801000000000001AAA');`).notImplemented).toMatch(/lookup Unlisted__c, whose targets the schema does not list/);
  });

  it('saves a record that leaves them empty', () => {
    expect(run(`insert new Lead(LastName = 'a');`).notImplemented).toBeNull();
  });
});
