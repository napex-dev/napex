import { describe, expect, it } from 'vitest';
import { NotImplementedError, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import { STANDARD, createdPlanFor, type PlatformFamily } from '@napex/org/saving';
import { nativeContext } from '@napex/apex-model/org-kit';
import { orgRuntime } from '@napex/project/org-kit';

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
  it('counts the saves a plan starts in the trigger depth', () => {
    const rt = runtime([`trigger Cd on ContentDocument (after insert) { System.debug('doc'); insert new ContentVersion(Title = 'again', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x')); }`]);
    const r = rt.runAnonymous(`insert new ContentVersion(Title = 'first', PathOnClient = 'a.txt', VersionData = Blob.valueOf('x'));`);
    expect(JSON.stringify(r)).toMatch(/maximum trigger depth exceeded/);
    expect(r.debug.filter((d) => d.message === 'doc')).toHaveLength(16);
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
