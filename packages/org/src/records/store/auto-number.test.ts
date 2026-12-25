import { describe, expect, it } from 'vitest';
import { datetimeValue, string, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import { formatAutoNumber, unmadeFields } from './auto-number.ts';
import { createRecordStore, type StoredFields } from '../index.ts';

const auto = (displayFormat?: string, more: Partial<FieldDescribe> = {}): FieldDescribe => ({ name: 'Ref__c', type: 'string', autoNumber: true, ...(displayFormat && { displayFormat }), ...more });
const object = (...fields: FieldDescribe[]): SObjectDescribe => ({ name: 'Thing__c', keyPrefix: 'a00', fields: [{ name: 'Id', type: 'id' }, ...fields] });

const noon = Date.UTC(2026, 11, 22, 12);
const early = Date.UTC(2026, 11, 22, 3);
const losAngeles = -8 * 3_600_000;

describe('auto number formats', () => {
  const text = (format: string, n: number) => formatAutoNumber(auto(format), n, { now: noon, orgOffset: 0 });

  it('pads to the zeros and keeps every digit of a wider number', () => {
    expect(text('REF-{000000}', 1)).toBe('REF-000001');
    expect(text('{0}', 12)).toBe('12');
    expect(text('#{00} x', 116)).toBe('#116 x');
  });

  it('fills the date tokens', () => {
    expect(text('{DD}/{MM}/{YY} {YYYY}-{00}', 1)).toBe('22/12/26 2026-01');
  });

  it('has no text for dated tokens while GMT and the org zone are on different dates', () => {
    expect(formatAutoNumber(auto('{YYYY}{MM}{DD}-{0}'), 1, { now: early, orgOffset: losAngeles })).toBeUndefined();
    expect(formatAutoNumber(auto('A-{0}'), 1, { now: early, orgOffset: losAngeles })).toBe('A-1');
  });

  it('has no text for an unknown format or token', () => {
    expect(formatAutoNumber(auto(), 1, { now: noon, orgOffset: 0 })).toBeUndefined();
    expect(text('{HH}-{0}', 1)).toBeUndefined();
  });
});

describe('auto numbers in the store', () => {
  const stored = (store: ReturnType<typeof createRecordStore>, id: string) => store.get(id)!.fields.get('ref__c')?.value;

  it('starts at the starting number, and a copy starts over', () => {
    const d = object(auto('{0}', { startingNumber: 7 }));
    const store = createRecordStore();
    const first = store.insert(d, new Map());
    expect(stored(store, first)).toEqual(string('7'));
    const copy = store.copy();
    expect(stored(copy, copy.insert(d, new Map()))).toEqual(string('7'));
  });

  it('goes on from the highest number of the seeded rows', () => {
    const d = object(auto('A-{0}'));
    const id = 'a000000000000001AAA';
    const store = createRecordStore([{ describe: d, id, fields: [{ name: 'Ref__c', value: string('A-5') }] }]);
    expect(stored(store, store.insert(d, new Map()))).toEqual(string('A-6'));
  });

  it('uses a number up on a rolled back insert', () => {
    const d = object(auto('{0}'));
    const store = createRecordStore();
    const mark = store.mark();
    store.insert(d, new Map());
    store.rollback(mark);
    expect(stored(store, store.insert(d, new Map()))).toEqual(string('2'));
  });

  it('leaves a field of unknown format without a value, and names it for the reader', () => {
    const d = object(auto());
    const store = createRecordStore();
    const carried: StoredFields = new Map([['ref__c', { name: 'Ref__c', value: string('mine') }]]);
    const id = store.insert(d, carried, { now: datetimeValue(noon) });
    expect(stored(store, id)).toBeUndefined();
    expect(unmadeFields(d, id, store.get(id)!.fields)?.get('ref__c')).toBe('the auto number Thing__c.Ref__c, whose display format is not known');
  });
});
