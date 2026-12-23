import { describe, expect, it } from 'vitest';
import { NotImplementedError, type FieldDescribe, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';
import { STANDARD, createdPlanFor, type PlatformFamily } from '@napex/stdlib';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { orgRuntime } from './org-runtime.ts';

// Records a plan creates are saved by plans of their own (docs/explanation/design/saves.md). The ContentVersion family is their first user; the conformance case order/004 is the evidence for what the org does.

const f = (name: string, extra: Partial<FieldDescribe> = {}): FieldDescribe => ({ name, type: 'string', nillable: true, ...extra });
const document: SObjectDescribe = { name: 'ContentDocument', keyPrefix: '069', fields: [{ name: 'Id', type: 'id' }, f('Title'), f('LatestPublishedVersionId', { type: 'reference', referenceTo: ['ContentVersion'] }), f('ContentSize', { type: 'int' }), f('FileType'), f('FileExtension')] };
const link: SObjectDescribe = {
  name: 'ContentDocumentLink',
  keyPrefix: '06A',
  fields: [{ name: 'Id', type: 'id' }, f('LinkedEntityId', { type: 'reference', createable: true, referenceTo: ['User'] }), f('ContentDocumentId', { type: 'reference', createable: true, referenceTo: ['ContentDocument'] }), f('ShareType', { type: 'picklist' }), f('Visibility', { type: 'picklist' })],
};
const version: SObjectDescribe = {
  name: 'ContentVersion',
  keyPrefix: '068',
  fields: [
    { name: 'Id', type: 'id' },
    f('ContentDocumentId', { type: 'reference', createable: true, referenceTo: ['ContentDocument'] }),
    f('Title', { createable: true }),
    f('PathOnClient', { createable: true }),
    f('VersionData', { type: 'base64', createable: true }),
    f('VersionNumber'),
    { name: 'IsLatest', type: 'boolean' },
    f('ContentSize', { type: 'int' }),
    f('FileType'),
    f('FileExtension'),
  ],
};
const runtime = (triggers: string[] = []) => {
  const rt = orgRuntime({ objects: [document, link, version] });
  triggers.forEach((t, i) => rt.loadTrigger(t, `T${i}.trigger`));
  return rt;
};
const ctx = nativeContext();

describe('a ContentVersion creates its ContentDocument', () => {
  it('through the document\'s own save: its triggers run before the version is stored', () => {
    const rt = runtime([
      `trigger Cd on ContentDocument (before insert, after insert, after update) { System.debug('CD ' + Trigger.operationType + ' ' + (Trigger.new[0].Id != null)); }`,
      `trigger Cv on ContentVersion (before insert, after insert) { System.debug('CV ' + Trigger.operationType + ' ' + (Trigger.new[0].ContentDocumentId != null)); }`,
    ]);
    const r = rt.runAnonymous(`insert new ContentVersion(Title = 'a', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x'));`);
    expect(r.exception).toBeNull();
    expect(r.debug.map((d) => d.message)).toEqual(['CV BEFORE_INSERT false', 'CD BEFORE_INSERT false', 'CD AFTER_INSERT true', 'CD AFTER_UPDATE true', 'CV AFTER_INSERT true']);
  });

  it('a rolled back attempt leaves no ContentDocument of the row that failed', () => {
    const r = runtime().runAnonymous(
      `List<Database.SaveResult> rs = Database.insert(new List<ContentVersion>{ new ContentVersion(Title = 'bad', VersionData = Blob.valueOf('z')), new ContentVersion(Title = 'good', PathOnClient = 'g.txt', VersionData = Blob.valueOf('z')) }, false);\n` +
        `System.debug(rs[0].isSuccess() + ' ' + rs[1].isSuccess() + ' ' + [SELECT COUNT() FROM ContentDocument] + ' ' + [SELECT COUNT() FROM ContentDocumentLink]);`,
    );
    expect(r.exception).toBeNull();
    expect(r.debug.map((d) => d.message)).toEqual(['false true 1 1']);
  });

  it('counts the saves a plan starts in the trigger depth', () => {
    // Each document's trigger is one trigger running, so the chain stops after 16 of them (case triggers/023).
    const rt = runtime([`trigger Cd on ContentDocument (after insert) { System.debug('doc'); insert new ContentVersion(Title = 'again', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x')); }`]);
    const r = rt.runAnonymous(`insert new ContentVersion(Title = 'first', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x'));`);
    expect(JSON.stringify(r)).toMatch(/maximum trigger depth exceeded/);
    expect(r.debug.filter((d) => d.message === 'doc')).toHaveLength(16);
  });

  it('does not count as DML statements', () => {
    const r = runtime().runAnonymous(`insert new ContentVersion(Title = 'a', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x'));\nSystem.debug(Limits.getDmlStatements());`);
    expect(r.debug.map((d) => d.message)).toEqual(['1']);
  });
});

describe('the plan of a created record', () => {
  const family = (plan = STANDARD): PlatformFamily => ({ family: 'test', objects: [], created: [{ object: 'Widget__c', by: 'Gadget__c', plans: { insert: plan } }] });

  it('is a Gap without a plan probe', () => {
    expect(() => createdPlanFor(ctx, 'Gadget__c', 'Widget__c', 'insert', [family()])).toThrow(NotImplementedError);
    expect(() => createdPlanFor(ctx, 'Gadget__c', 'Widget__c', 'insert', [family()])).toThrow(/no plan probe/);
  });

  it('is a Gap for a record or a kind the layer has no plan for, or one made by something else', () => {
    const pinned = family(STANDARD.pinnedBy('order/004-plan-probe-content-document.apex'));
    expect(() => createdPlanFor(ctx, 'Gadget__c', 'Widget__c', 'update', [pinned])).toThrow(/no plan/);
    expect(() => createdPlanFor(ctx, 'Other__c', 'Widget__c', 'insert', [pinned])).toThrow(/no plan/);
    expect(createdPlanFor(ctx, 'gadget__c', 'widget__c', 'insert', [pinned])).toMatchObject({ dml: false });
  });
});
