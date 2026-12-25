// lightning-record-picker's server side over a live org: search, the chosen record, filter, and the user's access and sharing (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject, readOrgData } from '@napex/project';
import { openLiveOrg, type Json, type LiveOrg } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-picker-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;
const object = (label: string, sharing = 'ReadWrite') =>
  xml('CustomObject', `<label>${label}</label><pluralLabel>${label}s</pluralLabel><nameField><label>${label} Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>${sharing}</sharingModel>`);
const field = (name: string, type: string, extra = '') => xml('CustomField', `<fullName>${name}</fullName><label>${name}</label><type>${type}</type>${extra}`);
const values = (...names: string[]) => `<valueSet><valueSetDefinition>${names.map((n) => `<value><fullName>${n}</fullName><default>false</default><label>${n} label</label></value>`).join('')}</valueSetDefinition></valueSet>`;

const CRATE = 'force-app/objects/Crate__c';
write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/objects/Shed__c/Shed__c.object-meta.xml', object('Shed'));
write('force-app/layouts/Crate__c-Crate__c Layout.layout-meta.xml', xml('Layout', '<layoutSections><label>Main</label><layoutColumns><layoutItems><behavior>Edit</behavior><field>Name</field></layoutItems><layoutItems><behavior>Edit</behavior><field>Code__c</field></layoutItems></layoutColumns></layoutSections>'));
write(`${CRATE}/Crate__c.object-meta.xml`, object('Crate', 'Private'));
write(`${CRATE}/fields/Shed__c.field-meta.xml`, field('Shed__c', 'Lookup', '<referenceTo>Shed__c</referenceTo><relationshipName>Crates</relationshipName>'));
write(`${CRATE}/fields/Code__c.field-meta.xml`, field('Code__c', 'Text', '<length>40</length>'));
write(`${CRATE}/fields/Secret__c.field-meta.xml`, field('Secret__c', 'Text', '<length>40</length>'));
write(`${CRATE}/fields/Weight__c.field-meta.xml`, field('Weight__c', 'Number', '<precision>8</precision><scale>1</scale>'));
write(`${CRATE}/fields/Packed__c.field-meta.xml`, field('Packed__c', 'Date'));
write(`${CRATE}/fields/Fragile__c.field-meta.xml`, field('Fragile__c', 'Checkbox', '<defaultValue>false</defaultValue>'));
write(`${CRATE}/fields/Kind__c.field-meta.xml`, field('Kind__c', 'Picklist', values('Wood', 'Tin')));
write(`${CRATE}/fields/Marks__c.field-meta.xml`, field('Marks__c', 'MultiselectPicklist', `<visibleLines>3</visibleLines>${values('Red', 'Blue')}`));
const permit = (name: string, readable = true) => `<fieldPermissions><field>Crate__c.${name}</field><readable>${readable}</readable><editable>${readable}</editable></fieldPermissions>`;
write(
  'force-app/profiles/Packer.profile-meta.xml',
  xml('Profile', `<userLicense>Salesforce</userLicense><objectPermissions><object>Crate__c</object><allowRead>true</allowRead><allowCreate>true</allowCreate></objectPermissions>${permit('Code__c')}${permit('Weight__c')}${permit('Secret__c', false)}`),
);
write('force-app/profiles/Visitor.profile-meta.xml', xml('Profile', '<userLicense>Salesforce</userLicense>'));
write('seed/Shed__c.csv', 'Id,Name\na015B2000000001QAA,North shed\na015B2000000002QAA,South shed\n');
write(
  'seed/Crate__c.csv',
  [
    'Id,Name,Shed__c,Code__c,Secret__c,Weight__c,Packed__c,Fragile__c,Kind__c,Marks__c',
    'a005B2000000001QAA,Apple crate,a015B2000000001QAA,AP-1,hush,12.5,2024-03-05,true,Wood,Red',
    "a005B2000000002QAA,Pear crate,a015B2000000002QAA,PE_2,,1,2025-06-01,false,Tin,Red;Blue",
    "a005B2000000003QAA,Plum's 100% crate,,PL-3,apple,,,false,,",
    '',
  ].join('\n'),
);

const APPLE = 'a005B2000000001QAA';
const PEAR = 'a005B2000000002QAA';
const PLUM = 'a005B2000000003QAA';
let org: LiveOrg;
beforeEach(() => {
  org = openLiveOrg(() => openProject(root, { keyPrefixes: { Crate__c: 'a00', Shed__c: 'a01' } }), { seed: (project) => readOrgData(project, join(root, 'seed')).records });
});

const run = (name: 'search' | 'record', args: { [name: string]: Json }) => org.uiCall({ adapter: `lightning/recordPicker.${name}`, args: { objectApiName: 'Crate__c', ...args } }).outcome as any;
const found = (args: { [name: string]: Json }): string[] => {
  const outcome = run('search', args);
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value.records.map((r: any) => r.id);
};
const where = (filterLogic: string | undefined, ...criteria: [string, string, Json][]) =>
  found({ searchTerm: '', filter: { criteria: criteria.map(([fieldPath, operator, value]) => ({ fieldPath, operator, value })), ...(filterLogic && { filterLogic }) } });
const as = (profile: string) => {
  const user = org.setUser({ profile });
  if ('refused' in user) throw new Error(user.refused);
};

describe('search', () => {
  it('raises a Gap for the recently viewed records an empty picker offers', () => {
    expect(run('search', { searchTerm: '', recent: true })).toMatchObject({ kind: 'gap' });
  });

  it('gives a custom object the icon of its tab', () => {
    expect(run('record', {}).value.object.iconName).toBeUndefined();
    write('force-app/tabs/Crate__c.tab-meta.xml', xml('CustomTab', '<customObject>true</customObject><motif>Custom53: Bell</motif>'));
    org.reload();
    expect(run('record', {}).value.object.iconName).toBe('custom:custom53');
    rmSync(join(root, 'force-app/tabs'), { recursive: true });
  });

  it('matches the name anywhere in it, in any case, and takes wildcards and quotes literally', () => {
    expect(found({ searchTerm: 'PL' })).toEqual([APPLE, PLUM]);
    expect(found({ searchTerm: "plum's 100%" })).toEqual([PLUM]);
    expect(found({ searchTerm: '_' })).toEqual([]);
  });

  it('offers the first hundred matches in the order they were made, not of their names', () => {
    const made = Array.from({ length: 101 }, (_, i) => {
      const fields = { Name: `Box ${String(101 - i).padStart(3, '0')}` };
      return (org.uiCall({ adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Crate__c', fields } } }).outcome as unknown as { value: { id: string } }).value.id;
    });
    expect(found({ searchTerm: 'box' })).toEqual(made.slice(0, 100));
  });

  it('searches the term as typed, spaces at its ends included', () => {
    expect(found({ searchTerm: ' crate' })).toEqual([APPLE, PEAR, PLUM]);
    expect(found({ searchTerm: 'apple ' })).toEqual([APPLE]);
    expect(found({ searchTerm: ' apple' })).toEqual([]);
  });

  it('answers an object that is none with ERR_RP003, at once', () => {
    for (const name of ['search', 'record'] as const) {
      expect(run(name, { objectApiName: 'Nope__c', searchTerm: 'a' })).toMatchObject({ kind: 'error', error: { body: [{ errorCode: 'ERR_RP003' }] } });
    }
  });

  it('answers a search with a field that names none with ERR_RP008, and loads all the same', () => {
    const configs: { [name: string]: Json }[] = [{ displayInfo: { primaryField: 'Nope__c' } }, { matchingInfo: { additionalFields: [{ fieldPath: 'Nope__c' }] } }];
    for (const config of configs) {
      expect(run('record', config)).toMatchObject({ kind: 'result', value: { record: null } });
      expect(run('search', { searchTerm: 'apple', ...config })).toMatchObject({ kind: 'error', error: { body: [{ errorCode: 'ERR_RP008' }] } });
      expect(run('record', { recordId: APPLE, ...config })).toMatchObject({ kind: 'gap' });
    }
  });

  it('matches the fields and the mode matchingInfo names', () => {
    const matchingInfo = { primaryField: { fieldPath: 'Name', mode: 'startsWith' }, additionalFields: [{ fieldPath: 'Code__c' }, { fieldPath: 'Shed__r.Name' }] };
    expect(found({ searchTerm: 'crate', matchingInfo })).toEqual([]);
    expect(found({ searchTerm: 'e_2', matchingInfo })).toEqual([PEAR]);
    expect(found({ searchTerm: 'north', matchingInfo })).toEqual([APPLE]);
  });

  it('gives the primary field and the first additional field as they are displayed', () => {
    expect(run('search', { searchTerm: 'apple', displayInfo: { additionalFields: ['Kind__c', 'Code__c'] } })).toMatchObject({ kind: 'gap' });
    const outcome = run('search', { searchTerm: 'apple', displayInfo: { additionalFields: ['Kind__c'] } });
    expect(outcome.value.records).toEqual([{ id: APPLE, primary: 'Apple crate', additional: 'Wood label' }]);
    const other = run('search', { searchTerm: 'apple', displayInfo: { primaryField: 'Code__c', additionalFields: ['Shed__r.Name'] } });
    expect(other.value.records).toEqual([{ id: APPLE, primary: 'AP-1', additional: 'North shed' }]);
  });

  it('raises a Gap for a displayInfo or matchingInfo field the user may not read', () => {
    as('Packer');
    const configs: { [name: string]: Json }[] = [{ displayInfo: { additionalFields: ['Secret__c'] } }, { matchingInfo: { additionalFields: [{ fieldPath: 'Secret__c' }] } }];
    for (const config of configs) {
      expect(run('search', { searchTerm: 'crate', ...config })).toMatchObject({ kind: 'gap', message: expect.stringContaining('Secret__c, which the user may not read') });
    }
    expect(run('search', { searchTerm: 'crate' })).toMatchObject({ kind: 'result' });
  });

  it('keeps sharing: only the own records', () => {
    as('Packer');
    expect(found({ searchTerm: 'crate' })).toEqual([]);
    const made = org.uiCall({ adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Crate__c', fields: { Name: 'Own crate', Code__c: 'OW' } } } }).outcome as any;
    const outcome = run('search', { searchTerm: 'crate' });
    expect(outcome.value.records).toEqual([{ id: made.value.id, primary: 'Own crate' }]);
  });

  it('refuses an object the user may not read', () => {
    as('Visitor');
    for (const name of ['search', 'record'] as const) expect(run(name, { searchTerm: 'a' })).toMatchObject({ kind: 'error', error: { status: 403, body: [{ errorCode: 'INSUFFICIENT_ACCESS' }] } });
  });
});

describe('the record of a value', () => {
  it('gives the record with its displayed fields and the object labels', () => {
    const outcome = run('record', { recordId: PEAR, displayInfo: { additionalFields: ['Code__c'] } });
    expect(outcome.value).toEqual({ object: { apiName: 'Crate__c', label: 'Crate', labelPlural: 'Crates' }, record: { id: PEAR, primary: 'Pear crate', additional: 'PE_2' } });
    expect(run('record', {}).value.record).toBeNull();
  });

  it('is an error for a record not shared with the user, or of another object', () => {
    expect(run('record', { recordId: 'a015B2000000001QAA' })).toMatchObject({ kind: 'gap', message: expect.stringContaining('a value that is no Crate__c record') });
    as('Packer');
    expect(run('record', { recordId: APPLE })).toMatchObject({ kind: 'error', error: { status: 404 } });
  });
});

describe('filter', () => {
  it('takes each operator over the types of field', () => {
    expect(where(undefined, ['Weight__c', 'gt', 1])).toEqual([APPLE]);
    expect(where(undefined, ['Weight__c', 'lte', 1])).toEqual([PEAR]);
    expect(where(undefined, ['Weight__c', 'eq', null])).toEqual([PLUM]);
    expect(where(undefined, ['Fragile__c', 'eq', true])).toEqual([APPLE]);
    expect(where(undefined, ['Code__c', 'like', 'P%'])).toEqual([PEAR, PLUM]);
    expect(where(undefined, ['Kind__c', 'ne', 'Wood'])).toEqual([PEAR, PLUM]);
    expect(where(undefined, ['Id', 'nin', [APPLE, PEAR]])).toEqual([PLUM]);
    expect(where(undefined, ['Id', 'nin', []])).toEqual([APPLE, PEAR, PLUM]);
    expect(where(undefined, ['Id', 'in', []])).toEqual([]);
    expect(where(undefined, ['Shed__r.Name', 'eq', 'South shed'])).toEqual([PEAR]);
    expect(where(undefined, ['Packed__c', 'lt', { value: '2025-01-01' }])).toEqual([APPLE]);
    expect(where(undefined, ['Packed__c', 'gt', { literal: 'TODAY' }])).toEqual([]);
  });

  it('joins the criteria with AND, or as filterLogic says', () => {
    const criteria: [string, string, Json][] = [['Kind__c', 'eq', 'Wood'], ['Weight__c', 'eq', 1], ['Fragile__c', 'eq', false]];
    expect(where(undefined, ...criteria)).toEqual([]);
    expect(where('1 OR 2 AND 3', ...criteria)).toEqual([APPLE, PEAR]);
    expect(where('(1 OR 2) AND NOT 3', ...criteria)).toEqual([APPLE]);
    expect(where('NOT(1 or 2) and 3', ...criteria)).toEqual([PLUM]);
  });

  it('applies to the search term too', () => {
    expect(found({ searchTerm: 'p', filter: { criteria: [{ fieldPath: 'Kind__c', operator: 'eq', value: 'Tin' }] } })).toEqual([PEAR]);
  });

  const invalid = (filter: Json) => expect(run('record', { filter }), JSON.stringify(filter)).toMatchObject({ kind: 'gap', message: expect.stringContaining('invalid record picker filter') });
  const gap = (filter: Json) => expect(run('record', { filter }), JSON.stringify(filter)).toMatchObject({ kind: 'gap', message: expect.stringContaining('filter') });
  const one = (fieldPath: string, operator: string, value: Json) => ({ criteria: [{ fieldPath, operator, value }] });

  it('stops with a Gap when it is wrong, before anything is searched', () => {
    invalid(one('Nope__c', 'eq', 1));
    invalid(one('Weight__c', 'eq', 'heavy'));
    invalid({ criteria: [{ fieldPath: 'Weight__c', operator: 'eq' }] });
    invalid({ ...one('Weight__c', 'eq', 1), filterLogic: '1 AND 2' });
    invalid({ ...one('Weight__c', 'eq', 1), filterLogic: '1 AND' });
    invalid({ criteria: [...one('Weight__c', 'eq', 1).criteria, ...one('Weight__c', 'eq', 2).criteria], filterLogic: '1' });
    as('Packer');
    invalid(one('Secret__c', 'eq', 'hush'));
  });

  it('is a Gap for what is not built, never a filter left out', () => {
    gap(one('Weight__c', 'between', [1, 2]));
    gap(one('Marks__c', 'includes', ['Blue']));
    gap(one('Marks__c', 'eq', 'Red'));
    gap(one('Packed__c', 'eq', '2024-03-05'));
    gap(one('Packed__c', 'eq', { range: { last_n_days: 7 } }));
    gap({ ...one('Weight__c', 'eq', 1), scope: 'mine' });
    gap({ criteria: [{ fieldPath: 'Weight__c', operator: 'eq', value: 1, extra: true }] });
  });
});
