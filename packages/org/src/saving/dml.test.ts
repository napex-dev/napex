import { describe, expect, it } from 'vitest';
import { type SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const parent: SObjectDescribe = {
  name: 'Parent__c',
  keyPrefix: 'a01',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true },
  ],
};
const child: SObjectDescribe = {
  name: 'Child__c',
  keyPrefix: 'a02',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Parent__c', label: 'Parent', type: 'reference', createable: true, referenceTo: ['Parent__c'], relationshipName: 'Parent__r', cascadeDelete: true },
  ],
};
const run = (script: string) => orgRuntime({ objects: [parent, child] }).runAnonymous(script);

describe('DML in memory', () => {
  it('starts every run with an empty org', () => {
    const script = `Parent__c p = new Parent__c();\ninsert p;\nSystem.debug(p.Id);`;
    expect(run(script).debug[0]!.message).toBe(run(script).debug[0]!.message);
  });
});

describe('undelete after a cascade', () => {
  it('brings back the children the delete took, and not one deleted before', () => {
    const r = run(`Parent__c p = new Parent__c();
insert p;
Child__c early = new Child__c(Parent__c = p.Id);
Child__c late = new Child__c(Parent__c = p.Id);
insert new List<Child__c>{ early, late };
delete early;
delete p;
undelete p;
System.debug([SELECT COUNT() FROM Child__c]);
System.debug([SELECT COUNT() FROM Child__c WHERE Id = :late.Id]);
System.debug([SELECT COUNT() FROM Child__c ALL ROWS]);`);
    expect(r.exception).toBeNull();
    expect(r.debug.map((d) => d.message)).toEqual(['1', '1', '2']);
  });
});

describe('a savepoint', () => {
  it('never gives a rolled-back Id to a later record', () => {
    const r = run(`Savepoint sp = Database.setSavepoint();
Parent__c a = new Parent__c();
insert a;
Database.rollback(sp);
Parent__c b = new Parent__c();
insert b;
System.debug(a.Id != b.Id);`);
    expect(r.debug.map((d) => d.message)).toEqual(['true']);
  });
});
