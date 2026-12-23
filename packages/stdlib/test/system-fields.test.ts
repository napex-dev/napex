import { boolean, datetimeValue, Decimal, decimal, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { describe, expect, it } from 'vitest';
import { createOrgStore, type StoredFields } from '../src/record-store.ts';

const field = (name: string, type: string, extra: object = {}) => ({ name, type, ...extra }) as unknown as SObjectDescribe['fields'][number];
const widget = {
  name: 'Widget__c',
  keyPrefix: 'a03',
  fields: [
    field('Id', 'id'),
    field('Name', 'string'),
    field('CreatedDate', 'datetime'),
    field('CreatedById', 'reference'),
    field('LastModifiedDate', 'datetime'),
    field('LastModifiedById', 'reference'),
    field('SystemModstamp', 'datetime'),
    field('OwnerId', 'reference'),
    field('Active__c', 'boolean'),
    field('Public__c', 'boolean', { defaultValue: true }),
    field('Stage__c', 'picklist', { picklist: [{ value: 'Open' }, { value: 'New', default: true }] }),
    field('Kind__c', 'picklist', { picklist: [{ value: 'A' }] }),
    field('Price__c', 'currency', { scale: 2 }),
  ],
} as SObjectDescribe;

const fieldsOf = (o: Record<string, Value>): StoredFields => new Map(Object.entries(o).map(([k, value]) => [k.toLowerCase(), { name: k, value }]));
const T1 = datetimeValue(1000);
const T2 = datetimeValue(2000);
const USER = '0055B2000000001AAA';
const OTHER = '0055B2000000002AAA';
const read = (f: StoredFields, name: string): Value | undefined => f.get(name.toLowerCase())?.value;

/** A store whose saves are by `user`. */
const storeBy = (user: string) => createOrgStore([], { runningUser: () => user });
/** The fields a record is stored with when the store inserts it. */
const inserted = (f: StoredFields, user = USER, now = T1): StoredFields => {
  const s = storeBy(user);
  return s.get(s.insert(widget, f, { now }))!.fields;
};
/** The fields a stored record has after the store updates it (the record was written as it is before). */
const updated = (f: StoredFields, user: string, now: Value): StoredFields => {
  const s = storeBy(user);
  const id = s.insert(widget, f, { asIs: true });
  s.update(id, () => {}, { now });
  return s.get(id)!.fields;
};

describe('system fields in the org store', () => {
  it('stamps audit fields and the owner with the running user on insert', () => {
    const f = inserted(fieldsOf({ Name: string('x') }));
    for (const n of ['CreatedDate', 'LastModifiedDate', 'SystemModstamp']) expect(read(f, n)).toEqual(T1);
    for (const n of ['CreatedById', 'LastModifiedById', 'OwnerId']) expect(read(f, n)).toEqual(string(USER));
  });

  it('stamps the runAs user the store is by, and keeps an owner that is set', () => {
    const f = inserted(fieldsOf({ OwnerId: string(USER) }), OTHER);
    expect(read(f, 'CreatedById')).toEqual(string(OTHER));
    expect(read(f, 'OwnerId')).toEqual(string(USER));
  });

  it('on update stamps only the modified fields', () => {
    const f = updated(fieldsOf({ CreatedDate: T1, CreatedById: string(USER), OwnerId: string(USER) }), OTHER, T2);
    expect(read(f, 'CreatedDate')).toEqual(T1);
    expect(read(f, 'CreatedById')).toEqual(string(USER));
    expect(read(f, 'LastModifiedDate')).toEqual(T2);
    expect(read(f, 'SystemModstamp')).toEqual(T2);
    expect(read(f, 'LastModifiedById')).toEqual(string(OTHER));
  });

  it('saves unset checkboxes as false, null ones too, and honours a describe default of true', () => {
    const f = inserted(fieldsOf({ Active__c: null }));
    expect(read(f, 'Active__c')).toEqual(boolean(false));
    expect(read(f, 'Public__c')).toEqual(boolean(true));
  });

  it('does not touch checkboxes on update', () => {
    expect(updated(fieldsOf({}), USER, T1).has('active__c')).toBe(false);
  });

  it('gives an unset picklist its describe default, and keeps one that is set', () => {
    const f = inserted(fieldsOf({}));
    expect(read(f, 'Stage__c')).toEqual(string('New'));
    expect(f.has('kind__c')).toBe(false);
    expect(read(inserted(fieldsOf({ Stage__c: string('Open') })), 'Stage__c')).toEqual(string('Open'));
  });

  it("gives a number the field's decimal places", () => {
    expect(read(inserted(fieldsOf({ Price__c: decimal(Decimal.parse('5')) })), 'Price__c')).toEqual(decimal(Decimal.parse('5.00')));
  });

  it('does not change the record the caller passed in', () => {
    const f = fieldsOf({ Name: string('x') });
    inserted(f);
    expect([...f.keys()]).toEqual(['name']);
  });

  it('answers from the describe whether a field is filled on create', () => {
    const s = createOrgStore();
    const by = (n: string) => widget.fields.find((x) => x.name === n)!;
    expect(s.filledOnCreate(by('Active__c'))).toBe(true);
    expect(s.filledOnCreate(by('Name'))).toBe(false);
    expect(s.filledOnCreate(field('Status', 'picklist', { defaultedOnCreate: true }))).toBe(true);
    expect(s.describeDefault(by('Active__c'), USER)).toEqual(boolean(false));
    expect(s.describeDefault(by('Public__c'), USER)).toEqual(boolean(true));
    expect(s.describeDefault(by('Stage__c'), USER)).toEqual(string('New'));
    expect(s.describeDefault(by('OwnerId'), USER)).toEqual(string(USER));
    expect(s.describeDefault(by('Name'), USER)).toBeUndefined();
  });

  it('stores rows written as they are, with asIs: seed data and the rows the platform makes keep their own values', () => {
    const s = storeBy(USER);
    const id = s.insert(widget, fieldsOf({ Name: string('seed'), Price__c: decimal(Decimal.parse('5')) }), { asIs: true });
    s.update(id, (f) => f.set('name', { name: 'Name', value: string('changed') }), { asIs: true });
    const f = s.get(id)!.fields;
    expect([...f.keys()].sort()).toEqual(['name', 'price__c']);
    expect(read(f, 'Price__c')).toEqual(decimal(Decimal.parse('5')));
  });
});
