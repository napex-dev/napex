import { describe, expect, it } from 'vitest';
import { string, type SObjectDescribe } from '@napex/apex-model';
import { createRecordStore, type StoredFields } from '../index.ts';
import { indexEntry } from './unique-values.ts';

const thing: SObjectDescribe = {
  name: 'Thing__c',
  keyPrefix: 'a00',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Key__c', type: 'string', custom: true, unique: true }],
};

const keyed = (key: string): StoredFields => new Map([['key__c', { name: 'Key__c', value: string(key) }]]);
const seeded = [{ describe: thing, id: 'a00000000000001AAA', fields: [{ name: 'Key__c', value: string('Seeded') }] }];
const holders = (store: ReturnType<typeof createRecordStore>, key: string) => store.holdersOf(indexEntry('Thing__c', 'key__c', key)).map((r) => r.id);

describe('the unique values index of the org store', () => {
  it('names the seed and run records that hold a value, whatever its case', () => {
    const store = createRecordStore(seeded);
    const id = store.insert(thing, keyed('Made'));
    expect(holders(store, 'seeded')).toEqual(['a00000000000001AAA']);
    expect(holders(store, 'made')).toEqual([id]);
    expect(holders(store, 'none')).toEqual([]);
  });

  it('follows an update, a delete and an undelete', () => {
    const store = createRecordStore(seeded);
    const id = store.insert(thing, keyed('first'));
    store.update(id, (fields) => void fields.set('key__c', { name: 'Key__c', value: string('second') }));
    expect([holders(store, 'first'), holders(store, 'second')]).toEqual([[], [id]]);
    store.delete(id);
    expect(holders(store, 'second')).toEqual([]);
    store.undelete(id);
    expect(holders(store, 'second')).toEqual([id]);
  });

  it('follows a rollback, and a copy of the store', () => {
    const store = createRecordStore(seeded);
    const mark = store.mark();
    store.update('a00000000000001AAA', (fields) => void fields.set('key__c', { name: 'Key__c', value: string('moved') }));
    const id = store.insert(thing, keyed('gone'));
    expect(holders(store.copy(), 'gone')).toEqual([id]);
    store.rollback(mark);
    expect([holders(store, 'gone'), holders(store, 'moved'), holders(store, 'seeded')]).toEqual([[], [], ['a00000000000001AAA']]);
  });
});
