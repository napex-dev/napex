// lightning/uiRecordApi and lightning/uiObjectInfoApi over a live org: records, object info, picklists, create defaults and writes, as the user a preview runs as (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject, readOrgData } from '@napex/project';
import { openLiveOrg, type CallReport, type Json, type LiveOrg } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-ui-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;
const object = (label: string, sharing = 'ReadWrite') =>
  xml('CustomObject', `<label>${label}</label><pluralLabel>${label}s</pluralLabel><nameField><label>${label} Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>${sharing}</sharingModel><compactLayoutAssignment>Short</compactLayoutAssignment>`);
const field = (name: string, label: string, type: string, extra = '') => xml('CustomField', `<fullName>${name}</fullName><label>${label}</label><type>${type}</type>${extra}`);
const values = (...names: string[]) => names.map((n) => `<value><fullName>${n}</fullName><default>false</default><label>${n} label</label></value>`).join('');
const setting = (value: string, ...controlling: string[]) => `<valueSettings>${controlling.map((c) => `<controllingFieldValue>${c}</controllingFieldValue>`).join('')}<valueName>${value}</valueName></valueSettings>`;

const OBJECTS = 'force-app/objects';
write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write(`${OBJECTS}/Shed__c/Shed__c.object-meta.xml`, object('Shed'));
write(`${OBJECTS}/Crate__c/Crate__c.object-meta.xml`, object('Crate', 'Private'));
write(`${OBJECTS}/Crate__c/fields/Shed__c.field-meta.xml`, field('Shed__c', 'Shed', 'Lookup', '<referenceTo>Shed__c</referenceTo><relationshipName>Crates</relationshipName>'));
write(`${OBJECTS}/Crate__c/fields/Weight__c.field-meta.xml`, field('Weight__c', 'Weight', 'Number', '<precision>8</precision><scale>1</scale>'));
write(`${OBJECTS}/Crate__c/fields/Packed__c.field-meta.xml`, field('Packed__c', 'Packed on', 'Date'));
write(`${OBJECTS}/Crate__c/fields/Secret__c.field-meta.xml`, field('Secret__c', 'Secret', 'Text', '<length>40</length>'));
write(`${OBJECTS}/Crate__c/fields/Kind__c.field-meta.xml`, field('Kind__c', 'Kind', 'Picklist', `<valueSet><restricted>true</restricted><valueSetDefinition>${values('Wood', 'Tin', 'Glass')}</valueSetDefinition></valueSet>`));
write(
  `${OBJECTS}/Crate__c/fields/Grade__c.field-meta.xml`,
  field('Grade__c', 'Grade', 'Picklist', `<valueSet><controllingField>Kind__c</controllingField><valueSetDefinition>${values('Oak', 'Pine', 'Thin')}</valueSetDefinition>${setting('Oak', 'Wood')}${setting('Pine', 'Wood')}${setting('Thin', 'Tin', 'Glass')}</valueSet>`),
);
write(`${OBJECTS}/Shed__c/fields/Heated__c.field-meta.xml`, field('Heated__c', 'Heated', 'Checkbox', '<defaultValue>false</defaultValue>'));
write(
  `${OBJECTS}/Shed__c/fields/Store__c.field-meta.xml`,
  field('Store__c', 'Store', 'Picklist', `<valueSet><controllingField>Heated__c</controllingField><valueSetDefinition>${values('Seeds', 'Paint', 'Rope')}</valueSetDefinition>${setting('Seeds', 'checked')}${setting('Paint', 'checked')}${setting('Rope', 'checked', 'unchecked')}</valueSet>`),
);
const picked = (name: string, ...names: string[]) => `<picklistValues><picklist>${name}</picklist>${names.map((n) => `<values><fullName>${n}</fullName><default>${n === 'Tin'}</default></values>`).join('')}</picklistValues>`;
write(`${OBJECTS}/Crate__c/recordTypes/Metal.recordType-meta.xml`, xml('RecordType', `<fullName>Metal</fullName><active>true</active><label>Metal crate</label>${picked('Kind__c', 'Tin', 'Glass')}${picked('Grade__c', 'Thin')}`));
write(`${OBJECTS}/Crate__c/validationRules/Light.validationRule-meta.xml`, xml('ValidationRule', '<fullName>Light</fullName><active>true</active><errorConditionFormula>Weight__c &gt; 100</errorConditionFormula><errorDisplayField>Weight__c</errorDisplayField><errorMessage>Too heavy</errorMessage>'));
write(`${OBJECTS}/Crate__c/validationRules/Named.validationRule-meta.xml`, xml('ValidationRule', '<fullName>Named</fullName><active>true</active><errorConditionFormula>Name = "no"</errorConditionFormula><errorMessage>No such name</errorMessage>'));
write(`${OBJECTS}/Crate__c/compactLayouts/Short.compactLayout-meta.xml`, xml('CompactLayout', '<fullName>Short</fullName><fields>Name</fields><fields>Weight__c</fields><label>Short</label>'));
const item = (name: string, behavior = 'Edit') => `<layoutItems><behavior>${behavior}</behavior><field>${name}</field></layoutItems>`;
write(
  'force-app/layouts/Crate__c-Crate Layout.layout-meta.xml',
  xml('Layout', `<layoutSections><editHeading>true</editHeading><label>Contents</label><layoutColumns>${item('Name', 'Required')}${item('Shed__c')}</layoutColumns><layoutColumns>${item('Kind__c')}${item('Secret__c')}</layoutColumns><style>TwoColumnsTopToBottom</style></layoutSections>`),
);
write('force-app/triggers/CrateTrigger.trigger', `trigger CrateTrigger on Crate__c (before insert, before update) { for (Crate__c c : Trigger.new) { if (c.Name == 'stamp') c.Secret__c = 'stamped'; if (c.Name == 'hand over') c.OwnerId = [SELECT Id FROM User WHERE Username = 'test-user@example.com'].Id; } }`);
const permit = (name: string, read = true, edit = true) => `<fieldPermissions><field>Crate__c.${name}</field><readable>${read}</readable><editable>${edit}</editable></fieldPermissions>`;
write(
  'force-app/profiles/Packer.profile-meta.xml',
  xml('Profile', `<userLicense>Salesforce</userLicense>
  <objectPermissions><object>Crate__c</object><allowRead>true</allowRead><allowCreate>true</allowCreate><allowEdit>true</allowEdit></objectPermissions>
  ${permit('Weight__c')}${permit('Kind__c')}${permit('Grade__c')}${permit('Packed__c', true, false)}${permit('Secret__c', false, false)}`),
);
write(`${OBJECTS}/Tag__c/Tag__c.object-meta.xml`, object('Tag'));
write(`${OBJECTS}/Tag__c/fields/Shed__c.field-meta.xml`, field('Shed__c', 'Shed', 'Lookup', '<referenceTo>Shed__c</referenceTo><relationshipName>Tags</relationshipName>'));
write('force-app/layouts/Tag__c-Tag Layout.layout-meta.xml', xml('Layout', `<layoutSections><label>Tag</label><layoutColumns>${item('Name')}${item('Shed__c')}${item('OwnerId', 'Readonly')}</layoutColumns></layoutSections>`));
write('force-app/layouts/Account-Account Layout.layout-meta.xml', xml('Layout', `<layoutSections><label>Who</label><layoutColumns>${item('ParentId')}</layoutColumns></layoutSections>`));
write('seed/Shed__c.csv', 'Id,Name\na015B2000000001QAA,North shed\n');
write(
  'seed/Crate__c.csv',
  'Id,Name,Shed__c,Weight__c,Packed__c,Secret__c,Kind__c\na005B2000000001QAA,First,a015B2000000001QAA,12.5,2024-03-05,hush,Wood\na005B2000000002QAA,Second,,1,,,Tin\n',
);

const FIRST = 'a005B2000000001QAA';
const open = () => openProject(root, { keyPrefixes: { Crate__c: 'a00', Shed__c: 'a01', Tag__c: 'a02' } });
let org: LiveOrg;
beforeEach(() => {
  org = openLiveOrg(open, { seed: (project) => readOrgData(project, join(root, 'seed')).records });
});

const ui = (name: string, args: { [name: string]: Json }): CallReport => org.uiCall({ adapter: name, args });
const value = (name: string, args: { [name: string]: Json }): any => {
  const { outcome } = ui(name, args);
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};
const failed = (name: string, args: { [name: string]: Json }): any => {
  const { outcome } = ui(name, args);
  if (outcome.kind !== 'error') throw new Error(JSON.stringify(outcome));
  return outcome.error;
};
const record = 'lightning/uiRecordApi.';
const info = 'lightning/uiObjectInfoApi.';
const get = (fields: string[], extra: { [name: string]: Json } = {}) => value(`${record}getRecord`, { recordId: FIRST, fields, ...extra });
const packer = () => {
  const user = org.setUser({ profile: 'Packer' });
  if ('refused' in user) throw new Error(user.refused);
};

describe('getRecord', () => {
  it('gives values, display values and relationships as nested records', () => {
    const got = get(['Crate__c.Name', 'Crate__c.Weight__c', 'Crate__c.Packed__c', 'Crate__c.Kind__c', 'Crate__c.Shed__r.Name']);
    expect(got).toMatchObject({ apiName: 'Crate__c', id: FIRST, childRelationships: {}, recordTypeInfo: null });
    expect(got.fields.Name).toEqual({ value: 'First', displayValue: null });
    expect(got.fields.Weight__c.value).toBe(12.5);
    expect(got.fields.Packed__c).toEqual({ value: '2024-03-05', displayValue: '3/5/2024' });
    expect(got.fields.Kind__c).toEqual({ value: 'Wood', displayValue: 'Wood label' });
    expect(got.fields.Shed__r).toMatchObject({ displayValue: 'North shed', value: { apiName: 'Shed__c', id: 'a015B2000000001QAA', fields: { Name: { value: 'North shed' } } } });
    expect(Object.keys(got)).toEqual(expect.arrayContaining(['lastModifiedById', 'lastModifiedDate', 'systemModstamp', 'recordTypeId']));
  });

  it('takes field tokens, and gives null for a field without a value', () => {
    const got = value(`${record}getRecord`, { recordId: 'a005B2000000002QAA', fields: [{ objectApiName: 'Crate__c', fieldApiName: 'Packed__c' }, 'Crate__c.Shed__r.Name'] });
    expect(got.fields).toEqual({ Packed__c: { value: null, displayValue: null }, Shed__r: { value: null, displayValue: null } });
  });

  it('stops with a Gap at a required field the user may not read, whose message holds the query of the org', () => {
    packer();
    const id = value(`${record}createRecord`, { recordInput: { apiName: 'Crate__c', fields: { Name: 'mine' } } }).id;
    expect(ui(`${record}getRecord`, { recordId: id, fields: ['Crate__c.Secret__c'] }).outcome).toMatchObject({ kind: 'gap', message: expect.stringContaining('the message of INVALID_FIELD for the column Secret__c of Crate__c') });
    expect(value(`${record}getRecord`, { recordId: id, fields: ['Crate__c.Name'] }).fields.Name.value).toBe('mine');
  });

  it('keeps sharing: a record of a private object someone else owns is not given', () => {
    packer();
    expect(failed(`${record}getRecord`, { recordId: FIRST, fields: ['Crate__c.Name'] }).body[0].message).toBeTruthy();
  });

  it('leaves out what the chosen user may not read among the optional fields', () => {
    packer();
    const id = value(`${record}createRecord`, { recordInput: { apiName: 'Crate__c', fields: { Name: 'mine' } } }).id;
    const got = value(`${record}getRecord`, { recordId: id, fields: ['Crate__c.Name'], optionalFields: ['Crate__c.Secret__c', 'Crate__c.Weight__c'] });
    expect(Object.keys(got.fields)).toEqual(['Name', 'Weight__c']);
  });

  it('gives the fields of the layout in source', () => {
    const got = value(`${record}getRecord`, { recordId: FIRST, layoutTypes: ['Full'], modes: ['View'] });
    expect(Object.keys(got.fields).sort()).toEqual(['Kind__c', 'Name', 'Secret__c', 'Shed__c', 'Shed__r']);
    expect(Object.keys(value(`${record}getRecord`, { recordId: FIRST, layoutTypes: ['Compact'] }).fields).sort()).toEqual(['Name', 'Weight__c']);
  });

  it('is a Gap for a layout the source does not hold', () => {
    expect(ui(`${record}getRecord`, { recordId: 'a015B2000000001QAA', layoutTypes: ['Full'] }).outcome).toMatchObject({ kind: 'gap', message: expect.stringContaining('layout') });
  });

  it('answers several with a status each', () => {
    const got = value(`${record}getRecords`, { records: [{ recordIds: [FIRST, 'a005B2000000099QAA'], fields: ['Crate__c.Name'] }] });
    expect(got.hasErrors).toBe(true);
    expect(got.results.map((r: any) => r.statusCode)).toEqual([200, 404]);
    expect(got.results[0].result.fields.Name.value).toBe('First');
  });
});

describe('a user whose profile the source does not hold', () => {
  it('is a Gap for reads and writes, as their permissions are not known', () => {
    org.setUser({ profile: 'Standard Platform User' });
    const gap = { kind: 'gap', message: expect.stringContaining('the permissions of the Standard Platform User profile') };
    expect(ui(`${record}getRecord`, { recordId: FIRST, fields: ['Crate__c.Name'] }).outcome).toMatchObject(gap);
    expect(ui(`${record}createRecord`, { recordInput: { apiName: 'Crate__c', fields: { Name: 'x' } } }).outcome).toMatchObject(gap);
    org.setUser(undefined);
    expect(org.records('Crate__c').records.map((r) => r.name)).not.toContain('x');
  });
});

describe('as the published UI API data shows it', () => {
  it('takes a 15 character record Id', () => {
    const short = FIRST.slice(0, 15);
    expect(value(`${record}getRecord`, { recordId: short, fields: ['Crate__c.Name'] }).id).toBe(FIRST);
    expect(value(`${record}updateRecord`, { recordInput: { fields: { Id: short, Name: 'short' } } }).id).toBe(FIRST);
    expect(failed(`${record}getRecord`, { recordId: 'nonsense', fields: ['Crate__c.Name'] }).status).toBe(404);
  });

  it('refuses getRecord without fields or layoutTypes', () => {
    expect(failed(`${record}getRecord`, { recordId: FIRST })).toMatchObject({ status: 400, body: [{ errorCode: 'INVALID_INPUT_COMBINATION', message: "Must provide at least one of the parameters - 'fields', 'layoutTypes', 'optionalFields'." }] });
  });

  it('gives every key of a save error, null where it has no field', () => {
    const update = (fields: { [name: string]: Json }) => failed(`${record}updateRecord`, { recordInput: { fields: { Id: FIRST, ...fields } } }).body.output;
    expect(update({ Name: 'no' }).errors).toEqual([{ constituentField: null, duplicateRecordError: null, errorCode: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', field: null, fieldLabel: null, message: 'No such name' }]);
    expect(update({ Weight__c: 500 }).fieldErrors.Weight__c[0]).toMatchObject({ constituentField: null, duplicateRecordError: null });
    const missing = failed(`${record}createRecord`, { recordInput: { apiName: 'Account', fields: {} } }).body.output;
    expect(missing.fieldErrors.Name[0]).toMatchObject({ errorCode: 'REQUIRED_FIELD_MISSING', constituentField: 'Name' });
  });

  it('words a refused create and delete as the org does, without a status in the body', () => {
    const body = failed(`${record}createRecord`, { recordInput: { apiName: 'Account', fields: {} } }).body;
    expect(body.message).toBe('An error occurred while trying to update the record. Please try again.');
    expect(Object.keys(body)).toEqual(['message', 'enhancedErrorType', 'output']);
  });

  it('calls a field that always has a value required, and gives an Id its length', () => {
    const { fields } = value(`${info}getObjectInfo`, { objectApiName: 'Tag__c' });
    expect([fields.Id.required, fields.OwnerId.required, fields.Shed__c.required]).toEqual([true, true, false]);
    expect([fields.Id.length, fields.Shed__c.length]).toEqual([18, 18]);
    expect(value(`${info}getObjectInfo`, { objectApiName: 'Shed__c' }).childRelationships).toContainEqual({ childObjectApiName: 'Tag__c', fieldName: 'Shed__c', junctionIdListNames: [], junctionReferenceTo: [], relationshipName: 'Tags__r' });
  });

  it('gives a new record its owner, its relationships and the Master record type', () => {
    const got = value(`${record}getRecordCreateDefaults`, { objectApiName: 'Tag__c' });
    expect(got.record.recordTypeId).toBe('012000000000000AAA');
    expect(got.record.fields.Shed__r).toEqual({ value: null, displayValue: null });
    const owner = got.record.fields.OwnerId.value;
    expect(owner).toMatch(/^005/);
    expect(got.record.fields.Owner).toMatchObject({ displayValue: expect.any(String), value: { apiName: 'Name', id: owner, fields: { Id: { value: owner }, Name: {} } } });
    expect(got.layout.sections[0]).toMatchObject({ collapsible: false });
    const items = got.layout.sections[0].layoutRows.map((r: any) => r.layoutItems[0]);
    expect(items.map((i: any) => [i.lookupIdApiName, i.sortable])).toEqual([['Id', false], ['Shed__c', false], ['OwnerId', false]]);
  });

  it('labels a standard lookup on a layout without its ID', () => {
    const [row] = value(`${record}getRecordCreateDefaults`, { objectApiName: 'Account' }).layout.sections[0].layoutRows;
    expect(row.layoutItems[0].label).toBe('Parent Account');
    expect(row.layoutItems[0].layoutComponents[0].label).toBe('Parent Account ID');
  });
});

describe('getObjectInfo and picklists', () => {
  it('gives labels, field properties and record types', () => {
    const got = value(`${info}getObjectInfo`, { objectApiName: 'Crate__c' });
    expect(got).toMatchObject({ apiName: 'Crate__c', label: 'Crate', labelPlural: 'Crates', custom: true, createable: true, nameFields: ['Name'] });
    expect(got.fields.Weight__c).toMatchObject({ apiName: 'Weight__c', label: 'Weight', dataType: 'Double', precision: 8, scale: 1, required: false, updateable: true });
    expect(got.fields.Shed__c).toMatchObject({ dataType: 'Reference', reference: true, relationshipName: 'Shed__r', referenceToInfos: [{ apiName: 'Shed__c', nameFields: ['Name'] }] });
    expect(got.fields.Grade__c).toMatchObject({ controllerName: 'Kind__c', controllingFields: ['Kind__c'] });
    expect(got.dependentFields).toEqual({ Kind__c: { Grade__c: {} } });
    const metal = Object.values<any>(got.recordTypeInfos).find((t) => t.name === 'Metal crate')!;
    expect(got.recordTypeInfos[got.defaultRecordTypeId]).toBeDefined();
    expect(metal).toMatchObject({ available: true, master: false });
  });

  it('leaves out fields the user may not read, and marks what no recording gives', () => {
    packer();
    const report = ui(`${info}getObjectInfo`, { objectApiName: { objectApiName: 'Crate__c' } });
    const got = (report.outcome as any).value;
    expect(got.fields.Secret__c).toBeUndefined();
    expect(got.fields.Packed__c.updateable).toBe(false);
    expect(got.childRelationships).toEqual({ napexUnrecorded: expect.stringContaining('not an administrator') });
  });

  it('marks the theme and the junction list fields of a standard object, which no recording gives for each', () => {
    const event = value(`${info}getObjectInfo`, { objectApiName: 'Event' });
    expect(event.themeInfo).toEqual({ napexUnrecorded: 'themeInfo of Event in object info' });
    expect(event.fields.AcceptedEventInviteeIds).toEqual({ napexUnrecorded: 'Event.AcceptedEventInviteeIds in object info' });
    expect(value(`${info}getObjectInfo`, { objectApiName: 'Crate__c' }).themeInfo).toEqual({ color: '747E96', iconUrl: null });
  });

  it('gives several', () => {
    const got = value(`${info}getObjectInfos`, { objectApiNames: ['Crate__c', 'Nothing__c'] });
    expect(got.results.map((r: any) => r.statusCode)).toEqual([200, 403]);
  });

  const masterId = () => value(`${info}getObjectInfo`, { objectApiName: 'Shed__c' }).defaultRecordTypeId;
  const metalId = () => Object.values<any>(value(`${info}getObjectInfo`, { objectApiName: 'Crate__c' }).recordTypeInfos).find((t) => t.name === 'Metal crate')!.recordTypeId;

  it('gives the values of a record type, and dependent values with what controls them', () => {
    const kinds = value(`${info}getPicklistValues`, { recordTypeId: masterId(), fieldApiName: 'Crate__c.Kind__c' });
    expect(kinds.values.map((v: any) => v.label)).toEqual(['Wood label', 'Tin label', 'Glass label']);
    const grades = value(`${info}getPicklistValues`, { recordTypeId: masterId(), fieldApiName: { objectApiName: 'Crate__c', fieldApiName: 'Grade__c' } });
    expect(grades.controllerValues).toEqual({ Wood: 0, Tin: 1, Glass: 2 });
    expect(grades.values.map((v: any) => [v.value, v.validFor])).toEqual([['Oak', [0]], ['Pine', [0]], ['Thin', [1, 2]]]);
    const metal = value(`${info}getPicklistValues`, { recordTypeId: metalId(), fieldApiName: 'Crate__c.Kind__c' });
    expect(metal.values.map((v: any) => v.value)).toEqual(['Tin', 'Glass']);
    expect(metal.defaultValue).toMatchObject({ value: 'Tin' });
  });

  it('gives the values a checkbox controls', () => {
    const got = value(`${info}getPicklistValues`, { recordTypeId: masterId(), fieldApiName: 'Shed__c.Store__c' });
    expect(got.controllerValues).toEqual({ false: 0, true: 1 });
    expect(got.values.map((v: any) => [v.value, v.validFor])).toEqual([['Seeds', [1]], ['Paint', [1]], ['Rope', [0, 1]]]);
  });

  it('gives every picklist of a record type', () => {
    const got = value(`${info}getPicklistValuesByRecordType`, { objectApiName: 'Crate__c', recordTypeId: metalId() });
    expect(Object.keys(got.picklistFieldValues).sort()).toEqual(['Grade__c', 'Kind__c']);
    expect(got.picklistFieldValues.Grade__c.values.map((v: any) => v.value)).toEqual(['Thin']);
  });
});

describe('writes', () => {
  const update = (fields: { [name: string]: Json }) => ({ recordInput: { fields: { Id: FIRST, ...fields } } });

  it('saves through the triggers, converting the values a form gives', () => {
    value(`${record}updateRecord`, update({ Name: 'stamp', Weight__c: '40' }));
    expect(get(['Crate__c.Secret__c', 'Crate__c.Weight__c']).fields).toMatchObject({ Secret__c: { value: 'stamped' }, Weight__c: { value: 40 } });
  });

  it('gives a validation error in the UI API shape and keeps nothing', () => {
    const error = failed(`${record}updateRecord`, update({ Weight__c: 500 }));
    expect(error).toMatchObject({ status: 400, ok: false });
    expect(error.body.output.fieldErrors.Weight__c[0]).toMatchObject({ errorCode: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: 'Too heavy', field: 'Weight__c', fieldLabel: 'Weight' });
    const page = failed(`${record}updateRecord`, update({ Name: 'no' }));
    expect(page.body.output.errors[0]).toMatchObject({ message: 'No such name' });
    expect(get(['Crate__c.Weight__c']).fields.Weight__c.value).toBe(12.5);
  });

  it('refuses a field the user may not edit and an object they may not delete', () => {
    packer();
    const id = value(`${record}createRecord`, { recordInput: { apiName: 'Crate__c', fields: { Name: 'mine' } } }).id;
    const locked = failed(`${record}updateRecord`, { recordInput: { fields: { Id: id, Packed__c: '2024-01-01' } } });
    expect(JSON.stringify(locked.body.output)).toContain('Packed__c');
    expect(failed(`${record}deleteRecord`, { recordId: id }).body.message).toBeTruthy();
  });

  it('keeps a save that takes the record out of the user’s sight', () => {
    packer();
    const create = (name: string) => ({ recordInput: { apiName: 'Crate__c', fields: { Name: name } } });
    const id = value(`${record}createRecord`, create('mine')).id;
    expect(failed(`${record}updateRecord`, { recordInput: { fields: { Id: id, Name: 'hand over' } } })).toMatchObject({ status: 404 });
    expect(failed(`${record}createRecord`, create('hand over'))).toMatchObject({ status: 404 });
    org.setUser(undefined);
    expect(org.records('Crate__c', 'hand over').records).toHaveLength(2);
  });

  it('creates and deletes, over the same store as reads', () => {
    const made = value(`${record}createRecord`, { recordInput: { apiName: 'Crate__c', fields: { Name: 'Third', Shed__c: 'a015B2000000001QAA' } } });
    expect(made).toMatchObject({ apiName: 'Crate__c', fields: { Name: { value: 'Third' } } });
    expect(org.objectOf(made.id)).toEqual({ sobject: 'Crate__c' });
    expect(value(`${record}deleteRecord`, { recordId: made.id })).toBeNull();
    expect(org.objectOf(made.id)).toEqual({});
    expect(failed(`${record}getRecord`, { recordId: made.id, fields: ['Crate__c.Name'] }).status).toBe(404);
  });

  it('raises a Gap for a custom address field and its parts, and marks their entries of the object info', () => {
    write(`${OBJECTS}/Depot__c/Depot__c.object-meta.xml`, object('Depot'));
    write(`${OBJECTS}/Depot__c/fields/Where__c.field-meta.xml`, xml('CustomField', '<fullName>Where__c</fullName><label>Where</label><type>Address</type>'));
    org.reload();
    const asked: [string, { [name: string]: Json }][] = [
      [`${record}getRecordCreateDefaults`, { objectApiName: 'Depot__c', optionalFields: ['Depot__c.Where__c'] }],
      [`${record}createRecord`, { recordInput: { apiName: 'Depot__c', fields: { Where__Street__s: 'Sb' } } }],
    ];
    for (const [adapter, args] of asked) {
      expect(org.uiCall({ adapter, args }).outcome).toMatchObject({ kind: 'gap' });
    }
    const { fields } = value(`${info}getObjectInfo`, { objectApiName: 'Depot__c' });
    expect(fields.Name).toMatchObject({ dataType: 'String' });
    expect(fields.Where__c).toEqual({ napexUnrecorded: expect.stringContaining('custom address field Depot__c.Where__c') });
    expect(fields.Where__Street__s).toEqual(fields.Where__c);
  });

  it('gives the junction lists of a child relationship, as the org describes them', () => {
    const lists = (objectApiName: string) =>
      (value(`${info}getObjectInfo`, { objectApiName }).childRelationships as { relationshipName: string; junctionIdListNames: string[]; junctionReferenceTo: string[] }[])
        .filter((c) => c.junctionIdListNames.length)
        .map((c) => [c.relationshipName, c.junctionIdListNames.join('+'), c.junctionReferenceTo.join('+')]);
    expect(lists('Event')).toContainEqual(['AcceptedEventRelations', 'AcceptedEventInviteeIds', 'Calendar+Contact+Lead+User']);
    expect(lists('EmailMessage')).toContainEqual(['EmailMessageRelations', 'ToIds+CcIds+BccIds', 'Contact+Lead+User']);
  });

  it('gives the defaults of a new record with its layout', () => {
    const got = value(`${record}getRecordCreateDefaults`, { objectApiName: 'Crate__c' });
    expect(got.record).toMatchObject({ apiName: 'Crate__c', fields: { Name: { value: null } } });
    expect(got.layout.sections[0]).toMatchObject({ heading: 'Contents', columns: 2, useHeading: true });
    expect(got.layout.sections[0].layoutRows[0].layoutItems[0]).toMatchObject({ label: 'Crate Name', required: true, layoutComponents: [{ apiName: 'Name', componentType: 'Field' }] });
    expect(got.objectInfos.Crate__c.apiName).toBe('Crate__c');
  });
});

describe('what no recording pins down', () => {
  const stops = (name: string, args: { [name: string]: Json }, feature: string) => expect(ui(name, args).outcome).toMatchObject({ kind: 'gap', message: expect.stringContaining(feature) });

  it('stops at a write and at create defaults of an object the user may read but not create', () => {
    write('force-app/profiles/Looker.profile-meta.xml', xml('Profile', '<userLicense>Salesforce</userLicense><objectPermissions><object>Shed__c</object><allowRead>true</allowRead></objectPermissions>'));
    org.reload();
    const user = org.setUser({ profile: 'Looker' });
    if ('refused' in user) throw new Error(user.refused);
    stops(`${record}createRecord`, { recordInput: { apiName: 'Shed__c', fields: { Name: 'x' } } }, 'createRecord of an object the user may read but not create');
    stops(`${record}getRecordCreateDefaults`, { objectApiName: 'Shed__c' }, 'getRecordCreateDefaults of an object the user may not create');
    expect(value(`${record}getRecord`, { recordId: 'a015B2000000001QAA', fields: ['Shed__c.Name'] }).fields.Name.value).toBe('North shed');
  });

  it('stops at fields of several objects the record is not of', () => {
    stops(`${record}getRecord`, { recordId: FIRST, fields: ['Account.Name', 'Contact.LastName'] }, 'fields of several objects');
    expect(get(['Crate__c.Name']).fields.Name.value).toBe('First');
  });
});
