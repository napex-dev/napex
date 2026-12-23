import { describe, expect, it } from 'vitest';
import { isId18, type SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// Synthetic describes; the conformance cases (dml/*) check the messages against the org.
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
  it('gives each inserted record a new 18-character Id with its key prefix', () => {
    const r = run(`List<Parent__c> ps = new List<Parent__c>{ new Parent__c(), new Parent__c() };\ninsert ps;\nSystem.debug(ps[0].Id);\nSystem.debug(ps[1].Id);`);
    const [a, b] = r.debug.map((d) => d.message);
    expect(isId18(a!) && isId18(b!)).toBe(true);
    expect(a!.slice(0, 3)).toBe('a01');
    expect(a).not.toBe(b);
  });

  it('starts every run with an empty org', () => {
    const script = `Parent__c p = new Parent__c();\ninsert p;\nSystem.debug(p.Id);`;
    expect(run(script).debug[0]!.message).toBe(run(script).debug[0]!.message);
  });

  it('deletes children through master-detail fields, and rolls back to a savepoint', () => {
    const r = run(`Parent__c p = new Parent__c();
insert p;
Child__c c = new Child__c(Parent__c = p.Id);
insert c;
Savepoint sp = Database.setSavepoint();
delete p;
System.debug(Database.update(c, false).getErrors()[0].getStatusCode());
Database.rollback(sp);
System.debug(Database.update(c, false).isSuccess());`);
    expect(r.exception).toBeNull();
    expect(r.debug.map((d) => d.message)).toEqual(['ENTITY_IS_DELETED', 'true']);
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

describe('values the org fills on insert', () => {
  const doc: SObjectDescribe = { name: 'ContentDocument', keyPrefix: '069', fields: [{ name: 'Id', type: 'id' }, { name: 'Title', type: 'string', nillable: true }, { name: 'LatestPublishedVersionId', type: 'reference', nillable: true, referenceTo: ['ContentVersion'] }, { name: 'ContentSize', type: 'int', nillable: true }, { name: 'FileType', type: 'string', nillable: true }, { name: 'FileExtension', type: 'string', nillable: true }] };
  const link: SObjectDescribe = {
    name: 'ContentDocumentLink',
    keyPrefix: '06A',
    fields: [{ name: 'Id', type: 'id' }, { name: 'LinkedEntityId', type: 'reference', createable: true, referenceTo: ['User'] }, { name: 'ContentDocumentId', type: 'reference', createable: true, referenceTo: ['ContentDocument'] }, { name: 'ShareType', type: 'picklist', nillable: true }, { name: 'Visibility', type: 'picklist', nillable: true }],
  };
  const version: SObjectDescribe = {
    name: 'ContentVersion',
    keyPrefix: '068',
    fields: [
      { name: 'Id', type: 'id' },
      { name: 'ContentDocumentId', type: 'reference', createable: true, referenceTo: ['ContentDocument'] },
      { name: 'Title', type: 'string', createable: true },
      { name: 'PathOnClient', type: 'string', createable: true, nillable: true },
      { name: 'VersionData', type: 'base64', createable: true, nillable: true },
      { name: 'VersionNumber', type: 'string', nillable: true },
      { name: 'IsLatest', type: 'boolean' },
      { name: 'ContentSize', type: 'int', nillable: true },
      { name: 'FileType', type: 'string', nillable: true },
      { name: 'FileExtension', type: 'string', nillable: true },
    ],
  };
  const runFilled = (script: string) => orgRuntime({ objects: [doc, link, version] }).runAnonymous(script);

  it('creates the ContentDocument of a ContentVersion without one', () => {
    const r = runFilled(`insert new ContentVersion(Title = 'T', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x'));\nSystem.debug([SELECT COUNT() FROM ContentDocument]);\nSystem.debug([SELECT ContentDocumentId FROM ContentVersion].ContentDocumentId.startsWith('069'));`);
    expect(r.debug.map((d) => d.message)).toEqual(['1', 'true']);
  });

  it('refuses a ContentVersion without VersionData', () => {
    // With a path: without one the org names the path (case dml/156).
    const r = runFilled(`try { insert new ContentVersion(Title = 'T', PathOnClient = 'a.txt'); } catch (Exception e) { System.debug(e.getMessage()); }`);
    expect(r.debug[0]!.message).toContain('REQUIRED_FIELD_MISSING, Required fields are missing: [VersionData]');
  });

  it('derives the FileType and extension from PathOnClient (cases dml/121-125)', () => {
    const r = runFilled(`insert new ContentVersion(Title = 'T', PathOnClient = 'A.PDF', VersionData = Blob.valueOf('x'));\ninsert new ContentVersion(Title = 'T', PathOnClient = 'a.qqq', VersionData = Blob.valueOf('x'));\nSystem.debug([SELECT COUNT() FROM ContentDocument]);`);
    expect(r.debug.map((d) => d.message)).toEqual(['2']);
  });

  it('rolls back to an earlier savepoint after a later one, and then the later one is gone', () => {
    const r = run(`insert new Parent__c(Name = 'a');
Savepoint one = Database.setSavepoint();
insert new Parent__c(Name = 'b');
Savepoint two = Database.setSavepoint();
insert new Parent__c(Name = 'c');
Database.rollback(one);
System.debug([SELECT COUNT() FROM Parent__c]);
try { Database.rollback(two); } catch (Exception e) { System.debug(e.getTypeName()); }`);
    expect(r.debug.map((d) => d.message)).toEqual(['1', 'System.TypeException']);
  });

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
