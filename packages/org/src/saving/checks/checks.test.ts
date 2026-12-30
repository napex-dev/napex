import { findField, newSObject, sobjectOf, string, type ApexObject, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { createRecordStore, type StoredFields } from '../../records/index.ts';
import { duplicateErrors } from '../duplicates/duplicate-rules.ts';
import { standardContactMatches } from '../duplicates/standard-contact-match.ts';
import { restrictedDeleteRefusal } from '../order-of-execution/delete-relations.ts';
import { eventRefusal } from '../order-of-execution/event-refusal.ts';
import { restrictedPicklistRefusal } from '../order-of-execution/picklist-values.ts';
import { recordTypeRefusal } from '../order-of-execution/record-type-defaults.ts';
import type { CheckedOrg, SaveCheck } from './checked.ts';
import { fieldErrors, givenTooLong } from './field-checks.ts';
import { lookupFilterRefusals } from './lookup-filter.ts';
import { mixedDmlError, type Transaction } from './mixed-dml.ts';
import { requiredErrors } from './required-fields.ts';
import { uniqueErrors } from './unique-fields.ts';
import { validationErrors } from './validation-rules.ts';

const field = (name: string, type: string, extra: object = {}) => ({ name, type, createable: true, updateable: true, nillable: true, ...extra }) as FieldDescribe;
const schemaOf = (name: string, keyPrefix: string, fields: FieldDescribe[], extra: Partial<SObjectDescribe> = {}) => ({ name, keyPrefix, fields: [field('Id', 'id'), ...fields], ...extra }) as SObjectDescribe;

const box = schemaOf('Box__c', 'a01', [field('Name', 'string', { length: 5 })]);

function rowOf(d: SObjectDescribe, values: Record<string, string>): ApexObject {
  const row = newSObject(d);
  for (const [name, value] of Object.entries(values)) sobjectOf(row)!.fields.set(name.toLowerCase(), { name: findField(d, name)!.name, value: string(value) });
  return row;
}
const fieldsOf = (d: SObjectDescribe, values: Record<string, string>): StoredFields => sobjectOf(rowOf(d, values))!.fields;

function orgOf(schema: SObjectDescribe[], stated: Partial<CheckedOrg> = {}): CheckedOrg {
  const byName = new Map(schema.map((d) => [d.name.toLowerCase(), d]));
  return {
    loc: undefined as unknown as CheckedOrg['loc'],
    records: createRecordStore(),
    sobject: (name) => byName.get(name.toLowerCase()),
    orgHolds: () => false,
    userId: () => '005000000000001AAA',
    hidesFields: () => false,
    runningTest: () => false,
    textOf: (v: Value) => String((v as { v: unknown }).v),
    read: (_, fields, f) => fields.get(f.name.toLowerCase())?.value ?? null,
    validationFailures: () => () => false,
    ...stated,
  };
}

function checkOf(d: SObjectDescribe, values: Record<string, string>, org = orgOf([d]), over: Partial<SaveCheck> = {}): SaveCheck {
  const fields = fieldsOf(d, values);
  return { org, describe: d, insert: true, set: new Set(fields.keys()), fields, id: null, sameCall: new Set(), ...over };
}

const codes = (errors: { code: string }[]) => errors.map((e) => e.code);

describe('a check is a function of the row and the schema', () => {
  it('required fields: one that may not be null and has no value', () => {
    const d = schemaOf('Plain__c', 'a02', [field('Code__c', 'string', { nillable: false })]);
    expect(requiredErrors(checkOf(d, {}))).toEqual([{ code: 'REQUIRED_FIELD_MISSING', message: 'Required fields are missing: [Code__c]', fields: ['Code__c'] }]);
    expect(requiredErrors(checkOf(d, { Code__c: 'x' }))).toEqual([]);
  });

  it('unique fields: a value another record holds', () => {
    const d = schemaOf('Keyed__c', 'a03', [field('Key__c', 'string', { unique: true, custom: true, externalId: true })]);
    const org = orgOf([d]);
    const id = createdIn(org, d, { Key__c: 'k' });
    expect(codes(uniqueErrors(checkOf(d, { Key__c: 'K' }, org)))).toEqual(['DUPLICATE_VALUE']);
    expect(uniqueErrors(checkOf(d, { Key__c: 'k' }, org, { id }))).toEqual([]);
  });

  it('validation rules: a rule the row fails, with its message and field', () => {
    const d = schemaOf('Ruled__c', 'a04', [field('Name', 'string')], { validationRules: [{ name: 'Named', formula: 'ISBLANK(Name)', message: 'name it', field: 'name' }] });
    const org = orgOf([d], { validationFailures: (check) => () => !check.fields.has('name') });
    expect(validationErrors(checkOf(d, {}, org))).toEqual([{ code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: 'name it', fields: ['Name'] }]);
    expect(validationErrors(checkOf(d, { Name: 'a' }, org))).toEqual([]);
  });

  it('field values: a text too long, as given and as saved', () => {
    const row = sobjectOf(rowOf(box, { Name: 'longer' }))!;
    expect(fieldErrors(orgOf([box]), row)?.code).toBe('STRING_TOO_LONG');
    expect(givenTooLong(row)?.message).toBe('Name: data value too large: longer (max length=5)');
    expect(givenTooLong(sobjectOf(rowOf(box, { Name: 'short' }))!)).toBeNull();
  });

  it('field values: a text a flow wrote to a Time field is a Gap', () => {
    const d = schemaOf('Shop__c', 'a07', [field('Opens__c', 'time')]);
    expect(() => fieldErrors(orgOf([d]), sobjectOf(rowOf(d, { Opens__c: '5.00' }))!)).toThrow("a save of the text '5.00' that a flow wrote to the Time field Opens__c");
  });

  it('owners: an inactive one is refused only when the save changes to it, and is a Gap where no recording shows it', () => {
    const user = schemaOf('User', '005', [field('IsActive', 'boolean')]);
    const owned = (name: string) => schemaOf(name, 'a09', [field('OwnerId', 'reference', { referenceTo: ['User'] })]);
    const d = owned('Owned__c');
    const org = orgOf([user, d]);
    const off = createdIn(org, user, {});
    org.records.get(off)!.fields.set('isactive', { name: 'IsActive', value: { t: 'Boolean', v: false } });
    const row = sobjectOf(rowOf(d, { OwnerId: off }))!;
    const held = { id: 'a09000000000001AAA', describe: d, deleted: false, fields: fieldsOf(d, { OwnerId: off }) };
    expect(fieldErrors(org, row)?.code).toBe('INACTIVE_OWNER_OR_USER');
    expect(fieldErrors(org, row, undefined, held)).toBeNull();
    expect(() => fieldErrors(org, sobjectOf(rowOf(owned('Asset'), { OwnerId: off }))!)).toThrow('an inactive user as owner of Asset');
  });

  it('lookup filters: a named record that does not meet the filter', () => {
    const filtered = field('Box__c', 'reference', { referenceTo: ['Box__c'], lookupFilter: { items: [{ field: 'Box__c.Name', operation: 'equals', value: 'open' }] } });
    const d = schemaOf('Item__c', 'a05', [filtered]);
    const org = orgOf([d, box]);
    const shut = createdIn(org, box, { Name: 'shut' });
    const open = createdIn(org, box, { Name: 'open' });
    expect(codes(lookupFilterRefusals(org, sobjectOf(rowOf(d, { Box__c: shut }))!))).toEqual(['FIELD_FILTER_VALIDATION_EXCEPTION']);
    expect(lookupFilterRefusals(org, sobjectOf(rowOf(d, { Box__c: open }))!)).toEqual([]);
  });

  it('duplicate rules: a blocking rule whose matching rule finds another record', () => {
    const d = schemaOf('Twin__c', 'a06', [field('Name', 'string')], {
      matchingRules: [{ name: 'ByName', items: [{ field: 'Name', method: 'Exact', blank: 'NoMatch' }] }],
      duplicateRules: [{ name: 'Block', onInsert: 'Block', onUpdate: 'Block', alertText: 'seen', matchRules: [{ name: 'ByName', object: 'Twin__c' }] }],
    } as unknown as Partial<SObjectDescribe>);
    const org = orgOf([d]);
    createdIn(org, d, { Name: 'a' });
    expect(codes(duplicateErrors(checkOf(d, { Name: 'A' }, org)))).toEqual(['DUPLICATES_DETECTED']);
    expect(duplicateErrors(checkOf(d, { Name: 'b' }, org))).toEqual([]);
  });

  it('the standard Contact matching rule: the same name and email', () => {
    const d = schemaOf('Contact', '003', [field('FirstName', 'string'), field('LastName', 'string'), field('Email', 'email')]);
    const org = orgOf([d]);
    const id = createdIn(org, d, { FirstName: 'Ada', LastName: 'L', Email: 'a@example.com' });
    expect(standardContactMatches(org, fieldsOf(d, { FirstName: 'ada', LastName: 'l', Email: 'A@example.com' }), null)).toEqual([id]);
    expect(standardContactMatches(org, fieldsOf(d, { LastName: 'other' }), null)).toEqual([]);
  });

  it('mixed DML: a setup object after another object', () => {
    const role = schemaOf('UserRole', '00E', []);
    const transaction: Transaction = { runAs: [], job: null, firstDml: new Map() };
    expect(mixedDmlError(transaction, [rowOf(box, {})])).toBeNull();
    expect(mixedDmlError(transaction, [rowOf(role, {})])?.code).toBe('MIXED_DML_OPERATION');
  });

  it('restricted picklists: a value the picklist does not list', () => {
    const d = schemaOf('Pick__c', 'a07', [field('Tier__c', 'picklist', { restrictedPicklist: true, picklist: [{ value: 'Low', label: 'Low', active: true }] })]);
    const nothing = () => undefined;
    expect(restrictedPicklistRefusal(d, rowOf(d, { Tier__c: 'High' }), nothing)?.code).toBe('INVALID_OR_NULL_FOR_RESTRICTED_PICKLIST');
    expect(restrictedPicklistRefusal(d, rowOf(d, { Tier__c: 'low' }), nothing)).toBeNull();
  });

  it('record types: one the user is not assigned', () => {
    const d = schemaOf('Typed__c', 'a08', [field('RecordTypeId', 'reference')], { recordTypes: [{ developerName: 'Own', name: 'Own', id: '012000000000001AAA', active: true, unassigned: true }] });
    const view = (described: SObjectDescribe) => described;
    expect(recordTypeRefusal(d, rowOf(d, { RecordTypeId: '012000000000001AAA' }), view)?.code).toBe('INVALID_CROSS_REFERENCE_KEY');
    expect(recordTypeRefusal(d, rowOf(d, {}), view)).toBeNull();
  });

  it('record types: an Id that is no record type, in a flow', () => {
    const d = schemaOf('Typed__c', 'a08', [field('RecordTypeId', 'reference')], { recordTypes: [{ developerName: 'Own', name: 'Own', id: '012000000000001AAA', active: true }] });
    const view = (described: SObjectDescribe) => described;
    expect(recordTypeRefusal(d, rowOf(d, { RecordTypeId: '005000000000001AAA' }), view, true)?.code).toBe('INVALID_CROSS_REFERENCE_KEY');
    expect(recordTypeRefusal(d, rowOf(d, { RecordTypeId: '012000000000002AAA' }), view, true)?.code).toBe('INVALID_CROSS_REFERENCE_KEY');
    expect(recordTypeRefusal(d, rowOf(d, { RecordTypeId: '012000000000001AAA' }), view, true)).toBeNull();
    expect(recordTypeRefusal(d, rowOf(d, { RecordTypeId: 'nope' }), view, true)?.code).toBe('MALFORMED_ID');
    expect(recordTypeRefusal(d, rowOf(d, { RecordTypeId: '012000000000002AAA' }), view)).toBeNull();
  });

  it('lookups: a text that is no Id', () => {
    const d = schemaOf('Item__c', 'a05', [field('Box__c', 'reference', { referenceTo: ['Box__c'] })]);
    const row = sobjectOf(rowOf(d, { Box__c: 'nope' }))!;
    expect(fieldErrors(orgOf([d, box]), row)?.code).toBe('MALFORMED_ID');
  });

  it('lookups: an empty text, which only a flow that creates the record is recorded to save', () => {
    const d = schemaOf('Item__c', 'a05', [field('Box__c', 'reference', { referenceTo: ['Box__c'] })]);
    const row = sobjectOf(rowOf(d, { Box__c: '' }))!;
    expect(() => fieldErrors(orgOf([d, box]), row)).toThrow("lookup Box__c set to '', which is no 18-character Id");
  });

  it('restricted deletes: a case that names the record', () => {
    const parent = schemaOf('Account', '001', [field('Name', 'string')], { childRelationships: [{ childSObject: 'Case', field: 'AccountId', restrictedDelete: true }] });
    const child = schemaOf('Case', '500', [field('AccountId', 'reference'), field('CaseNumber', 'string')]);
    const org = orgOf([parent, child]);
    const records = createRecordStore();
    const id = records.insert(parent, fieldsOf(parent, { Name: 'Acme' }));
    records.insert(child, fieldsOf(child, { AccountId: id, CaseNumber: '00001' }));
    expect(restrictedDeleteRefusal(org, { records }, id)?.code).toBe('DELETE_FAILED');
  });

  it('events: an update of an __e object is refused before the call counts', () => {
    const event = schemaOf('Ping__e', 'e00', []);
    const loc = { loc: undefined as unknown as CheckedOrg['loc'] };
    expect(() => eventRefusal(loc, { verb: 'update', allOrNone: true, rows: [rowOf(event, {})] })).toThrow('use updateAsync() or updateImmediate() instead');
    expect(() => eventRefusal(loc, { verb: 'insert', allOrNone: true, rows: [rowOf(event, {})] })).not.toThrow();
  });
});

function createdIn(org: CheckedOrg, d: SObjectDescribe, values: Record<string, string>): string {
  return (org.records as ReturnType<typeof createRecordStore>).insert(d, fieldsOf(d, values));
}
