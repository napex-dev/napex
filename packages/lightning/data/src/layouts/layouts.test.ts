import { describe, expect, it } from 'vitest';
import { memoryTree, type SObjectSchema } from '@napex/schema';
import type { Ui } from '../context.ts';
import { projectLayouts } from './layouts.ts';

type Files = Record<string, string>;

const layout = (...fields: string[]) => `<Layout><layoutSections><layoutColumns>${fields.map((f) => `<layoutItems><field>${f}</field></layoutItems>`).join('')}</layoutColumns></layoutSections></Layout>`;
const assignment = (name: string, type?: string) => `<layoutAssignments><layout>${name}</layout>${type ? `<recordType>${type}</recordType>` : ''}</layoutAssignments>`;
const admin = (...assignments: string[]) => ({ 'profiles/Admin.profile-meta.xml': `<Profile>${assignments.join('')}</Profile>` });
const compact = (field: string) => `<CompactLayout><fields>${field}</fields></CompactLayout>`;
const assigns = (root: string, name: string) => `<${root}><compactLayoutAssignment>${name}</compactLayoutAssignment></${root}>`;

const CRATE = {
  name: 'Crate__c',
  fields: [{ name: 'Name' }, { name: 'Weight__c' }, { name: 'Kind__c' }],
  recordTypes: [{ id: '012', developerName: 'Big' }],
} as unknown as SObjectSchema;

function opened(...folders: (Files | [Files, string])[]) {
  const warnings: string[] = [];
  const layouts = projectLayouts({
    apiVersion: '68.0',
    sources: folders.map((folder, i) => (Array.isArray(folder) ? { tree: memoryTree(folder[0], `/${i}`), namespace: folder[1] } : { tree: memoryTree(folder, `/${i}`) })),
  });
  const ui = { access: { profile: () => ({ name: 'System Administrator' }) }, ctx: { sobject: () => undefined }, warn: (m: string) => warnings.push(m) } as unknown as Ui;
  const fields = (type: 'Full' | 'Compact', recordTypeId?: string) => layouts.fieldsOf(ui, CRATE, type, recordTypeId).flat();
  return { layouts, fields, warnings };
}

describe('the page layout of a user’s record', () => {
  const files = {
    'layouts/Crate__c-Plain.layout-meta.xml': layout('Name'),
    'main/layouts/Crate__c-Big %28one%29.layout-meta.xml': layout('Weight__c'),
    ...admin(assignment('Crate__c-Plain'), assignment('Crate__c-Big (one)', 'Crate__c.Big')),
  };

  it('is the one the profile assigns to the record type, else to the object', () => {
    const { fields } = opened(files);
    expect([fields('Full', '012'), fields('Full')]).toEqual([['Weight__c'], ['Name']]);
  });

  it('is the only one of the object when the profile assigns none, with a warning', () => {
    const { fields, warnings } = opened({ 'layouts/Crate__c-Plain.layout': layout('Name') });
    expect([fields('Full'), warnings]).toEqual([['Name'], [expect.stringContaining('assigns no page layout of Crate__c')]]);
  });

  it('is a Gap when source holds neither', () => {
    const { fields } = opened({ 'layouts/Crate__c-One.layout-meta.xml': layout('Name'), 'layouts/Crate__c-Two.layout-meta.xml': layout('Name') });
    expect(() => fields('Full')).toThrow('the page layout of Crate__c');
  });
});

describe('layouts of several source folders', () => {
  const short = 'objects/Crate__c/compactLayouts/Short.compactLayout-meta.xml';
  const object = 'objects/Crate__c/Crate__c.object-meta.xml';
  const page = 'layouts/Crate__c-Plain.layout-meta.xml';
  const base = { [page]: layout('Name'), [object]: assigns('CustomObject', 'Short'), [short]: compact('Name'), ...admin(assignment('Crate__c-Plain')) };

  it('are those of the folder deployed last', () => {
    const { fields } = opened(base, { [page]: layout('Kind__c'), [short]: compact('Weight__c') });
    expect([fields('Full'), fields('Compact')]).toEqual([['Kind__c'], ['Weight__c']]);
  });

  it('are the project’s, not those a namespaced library names the same', () => {
    const library: [Files, string] = [{ [page]: layout('Kind__c'), [short]: compact('Kind__c') }, 'lib'];
    for (const { fields } of [opened(library, base), opened(base, library)]) expect([fields('Full'), fields('Compact')]).toEqual([['Name'], ['Name']]);
  });

  it('keep the compact layouts of two objects apart, and take the record type’s', () => {
    const { fields } = opened(base, {
      'objects/Crate__c/recordTypes/Big.recordType-meta.xml': assigns('RecordType', 'Heavy'),
      'objects/Crate__c/compactLayouts/Heavy.compactLayout-meta.xml': compact('Weight__c'),
      'objects/Shed__c/compactLayouts/Short.compactLayout-meta.xml': compact('Kind__c'),
    });
    expect([fields('Compact'), fields('Compact', '012')]).toEqual([['Name'], ['Weight__c']]);
  });

  it('give the motif of an object’s tab', () => {
    const { layouts } = opened({ 'tabs/Crate__c.tab-meta.xml': '<CustomTab><motif>Custom1: Heart</motif></CustomTab>' });
    expect([layouts.tabMotif('Crate__c'), layouts.tabMotif('Shed__c')]).toEqual(['Custom1: Heart', undefined]);
  });
});
