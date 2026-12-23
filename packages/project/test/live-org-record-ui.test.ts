// getRecordUi and the compound fields of object info, which the record forms of a preview read (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openLiveOrg, openProject, readOrgData, type Json, type LiveOrg } from '@napex/project';

const root = mkdtempSync(join(tmpdir(), 'napex-record-ui-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;
const object = (label: string) =>
  xml('CustomObject', `<label>${label}</label><pluralLabel>${label}s</pluralLabel><nameField><label>${label} Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel>`);
const field = (name: string, type: string, extra = '') => xml('CustomField', `<fullName>${name}</fullName><label>${name.replace('__c', '')}</label><type>${type}</type>${extra}`);
const item = (name: string) => `<layoutItems><behavior>Edit</behavior><field>${name}</field></layoutItems>`;
const layout = (...names: string[]) => xml('Layout', `<layoutSections><label>Main</label><layoutColumns>${names.map(item).join('')}</layoutColumns></layoutSections>`);

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/objects/Barn__c/Barn__c.object-meta.xml', object('Barn'));
write('force-app/objects/Bale__c/Bale__c.object-meta.xml', object('Bale'));
write('force-app/objects/Bale__c/fields/Barn__c.field-meta.xml', field('Barn__c', 'Lookup', '<referenceTo>Barn__c</referenceTo><relationshipName>Bales</relationshipName>'));
write('force-app/objects/Bale__c/fields/Note__c.field-meta.xml', field('Note__c', 'LongTextArea', '<length>500</length><visibleLines>3</visibleLines>'));
write('force-app/layouts/Contact-Contact Layout.layout-meta.xml', layout('Name', 'MailingAddress', 'Email'));
write('seed/Barn__c.csv', 'Id,Name\na015B2000000001QAA,Red barn\n');
write('seed/Bale__c.csv', 'Id,Name,Barn__c,Note__c\na005B2000000001QAA,One,a015B2000000001QAA,dry\n');
write('seed/Contact.csv', 'Id,FirstName,LastName,MailingCity\n003000000000001AAA,Ada,Invented,Nowhere\n');

const open = () => openProject(root, { keyPrefixes: { Bale__c: 'a00', Barn__c: 'a01' } });
let org: LiveOrg;
beforeEach(() => {
  org = openLiveOrg(open, { seed: (project) => readOrgData(project, join(root, 'seed')).records });
});

const value = (adapter: string, args: { [name: string]: Json }): any => {
  const { outcome } = org.uiCall({ adapter, args });
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};
const recordUi = (recordId: string, optionalFields: string[], layoutTypes = ['Full']) =>
  value('lightning/uiRecordApi.getRecordUi', { recordIds: [recordId], layoutTypes, modes: ['View'], optionalFields });

describe('getRecordUi', () => {
  it('gives the records, their object infos and, for a lookup, the parent with its name', () => {
    const got = recordUi('a005B2000000001QAA', ['Bale__c.Barn__c', 'Bale__c.Note__c']);
    const record = got.records.a005B2000000001QAA;
    expect(record.fields.Note__c.value).toBe('dry');
    // The published form code reads the parent's Id off the nested record.
    expect(record.fields.Barn__r).toMatchObject({ displayValue: 'Red barn', value: { fields: { Id: { value: 'a015B2000000001QAA' } } } });
    expect(got.objectInfos.Bale__c.fields.Note__c).toMatchObject({ dataType: 'TextArea', extraTypeInfo: 'PlainTextArea' });
    // No page layout in source: the record is still given, without one.
    expect(got.layouts.Bale__c).toBeUndefined();
  });

  it("requires a custom object's text Name, which the form stars", () => {
    const got = recordUi('a005B2000000001QAA', ['Bale__c.Note__c']);
    expect(got.objectInfos.Bale__c.fields.Name.required).toBe(true);
    expect(got.objectInfos.Bale__c.fields.Note__c.required).toBe(false);
  });

  it('gives the page layout of source under its record type and type of layout', () => {
    const got = recordUi('003000000000001AAA', []);
    const [recordTypeId] = Object.keys(got.layouts.Contact);
    const view = got.layouts.Contact[recordTypeId!].Full.View;
    const names = view.sections.flatMap((s: any) => s.layoutRows.flatMap((r: any) => r.layoutItems.map((i: any) => i.layoutComponents[0].apiName)));
    expect(names).toEqual(['Name', 'MailingAddress', 'Email']);
  });

  it('gives a compound field as its constituent fields', () => {
    const got = recordUi('003000000000001AAA', ['Contact.Name', 'Contact.MailingAddress']);
    const fields = got.records['003000000000001AAA'].fields;
    expect(fields.FirstName.value).toBe('Ada');
    expect(fields.MailingCity.value).toBe('Nowhere');
    expect(fields.MailingAddress).toBeUndefined();
    const infos = got.objectInfos.Contact.fields;
    expect(infos.MailingCity.compoundFieldName).toBe('MailingAddress');
    expect(infos.MailingAddress.compound).toBe(true);
    expect(infos.FirstName).toMatchObject({ compoundFieldName: 'Name', compoundComponentName: 'FirstName' });
    expect(infos.Name).toMatchObject({ compound: true, extraTypeInfo: 'PersonName' });
  });

  it('puts the constituents of a compound field of the layout in the create defaults', () => {
    const got = value('lightning/uiRecordApi.getRecordCreateDefaults', { objectApiName: 'Contact' });
    expect(Object.keys(got.record.fields)).toEqual(expect.arrayContaining(['FirstName', 'LastName', 'MailingStreet', 'MailingCity']));
  });
});
