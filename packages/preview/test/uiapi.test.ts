// The browser side of lightning/uiRecordApi: the record input generators, and the record cache that the wires share.

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('/engine/lwc.js', () => ({ unwrap: (value: unknown) => value }));
vi.mock('../src/client/runtime.js', () => ({ gap: () => {}, showGap: () => {}, showCallProblem: () => {}, post: (_path: string, body: any) => answer(body) }));
vi.stubGlobal('window', { __boot: { name: 'demo' } });
vi.stubGlobal('location', { search: '' });

/** What the server holds: record Id to name. */
const names = new Map<string, string>();
const asked: string[] = [];
const answer = async ({ adapter, args, method }: { adapter?: string; args: any; method?: string }) => {
  asked.push(adapter ?? method!);
  let value: unknown = null;
  if (adapter?.endsWith('getRecord')) value = { apiName: 'Crate__c', id: args.recordId, fields: { Name: { value: names.get(args.recordId), displayValue: null } } };
  else if (adapter?.endsWith('updateRecord')) {
    names.set(args.recordInput.fields.Id, args.recordInput.fields.Name);
    value = { apiName: 'Crate__c', id: args.recordInput.fields.Id, fields: {} };
  } else if (method) value = 'apex';
  return { json: async () => ({ outcome: { kind: 'result', value } }) };
};

// The client is the browser's plain JavaScript, loaded as it is.
const load = (name: string) => import(/* @vite-ignore */ `../src/client/${name}.js`);
const settle = () => new Promise((done) => setTimeout(done, 10));

describe('the record cache', () => {
  beforeEach(() => {
    names.clear();
    names.set('a001', 'one').set('a002', 'two');
    asked.length = 0;
  });

  const wired = async (adapter: any, config: object) => {
    const seen: any[] = [];
    const wire = new adapter((value: any) => seen.push(value));
    wire.connect();
    wire.update(config);
    await settle();
    return { wire, seen, name: () => seen.at(-1).data?.fields.Name.value };
  };

  it('re-emits the wires that hold a record after a write or a notify, and no other', async () => {
    const { mockable, apexMethod } = await load('apex');
    const { updateRecord, notifyRecordUpdateAvailable } = await load('uiapi');
    const getRecord = mockable('lightning/uiRecordApi.getRecord');
    const first = await wired(getRecord, { recordId: 'a001' });
    const second = await wired(getRecord, { recordId: 'a001' });
    const other = await wired(getRecord, { recordId: 'a002' });
    const apex = await wired(apexMethod('Crates', 'list'), {});
    // Two components asking the same share one call.
    expect(asked.filter((a) => a.endsWith('getRecord'))).toHaveLength(2);
    asked.length = 0;

    await updateRecord({ fields: { Id: 'a001', Name: 'changed' } });
    await settle();
    expect([first.name(), second.name(), other.name()]).toEqual(['changed', 'changed', 'two']);
    expect(asked).toEqual(['lightning/uiRecordApi.updateRecord', 'lightning/uiRecordApi.getRecord']);
    expect(apex.seen.at(-1).data).toBe('apex');

    names.set('a002', 'by apex');
    await apexMethod('Crates', 'write')();
    await settle();
    expect(other.name()).toBe('two');
    await notifyRecordUpdateAvailable([{ recordId: 'a002' }]);
    expect(other.name()).toBe('by apex');
    for (const made of [first, second, other, apex]) made.wire.disconnect();
  });
});

describe('the config of a UI API wire', () => {
  it('fires without the optional parameters, and not without a required one', async () => {
    const { configOf } = await load('wire-config');
    const defaults = 'lightning/uiRecordApi.getRecordCreateDefaults';
    expect(configOf(defaults, { objectApiName: 'Crate__c', recordTypeId: undefined })).toEqual({ objectApiName: 'Crate__c' });
    expect(configOf(defaults, { objectApiName: null })).toBeUndefined();
    expect(configOf('lightning/uiRecordApi.getRecordUi', { recordIds: null, layoutTypes: ['Full'], modes: ['View'] })).toBeUndefined();
    expect(configOf('lightning/uiRecordApi.getRecord', { recordId: 'a001', fields: undefined })).toBeUndefined();
    expect(configOf('lightning/uiRecordApi.getRecord', { recordId: 'a001', fields: ['Crate__c.Name'], optionalFields: undefined })).toEqual({ recordId: 'a001', fields: ['Crate__c.Name'] });
    // Apex: every parameter the wire names has to be there.
    expect(configOf('Crates.list', { term: undefined })).toBeUndefined();
    expect(configOf('Crates.list', { term: null })).toEqual({ term: null });
  });
});

describe('record inputs', () => {
  const record = {
    apiName: 'Crate__c',
    id: 'a001',
    fields: { Name: { value: 'one' }, Weight__c: { value: 2 }, Total__c: { value: 4 }, Shed__r: { value: { apiName: 'Shed__c', id: 's', fields: {} } } },
  };
  const info = { fields: { Name: { createable: true, updateable: true }, Weight__c: { createable: true, updateable: false }, Total__c: { createable: false, updateable: false } } };

  it('keeps the fields that can be written, and the Id of an update', async () => {
    const { generateRecordInputForCreate, generateRecordInputForUpdate, createRecordInputFilteredByEditedFields } = await load('record-input');
    expect(generateRecordInputForCreate(record, info)).toEqual({ apiName: 'Crate__c', fields: { Name: 'one', Weight__c: 2 } });
    expect(generateRecordInputForUpdate(record, info)).toEqual({ fields: { Name: 'one', Id: 'a001' } });
    expect(createRecordInputFilteredByEditedFields({ fields: { Id: 'a001', Name: 'one', Weight__c: 3 } }, record)).toEqual({ fields: { Id: 'a001', Weight__c: 3 } });
    // The Id is the original record's, whether or not the input names it.
    expect(createRecordInputFilteredByEditedFields({ apiName: 'Crate__c', fields: { Name: 'new' } }, record)).toEqual({ fields: { Id: 'a001', Name: 'new' } });
  });

  it('reads through an empty relationship as null, and an unknown field as undefined', async () => {
    const { adapters } = await load('adapters');
    const read = adapters['lightning/uiRecordApi.getFieldValue'];
    const empty = { apiName: 'Crate__c', fields: { Shed__r: { value: null, displayValue: null } } };
    expect(read(empty, 'Crate__c.Shed__r.Name')).toBeNull();
    expect(adapters['lightning/uiRecordApi.getFieldDisplayValue'](empty, 'Crate__c.Shed__r.Name')).toBeNull();
    expect(read(empty, 'Crate__c.Other__c')).toBeUndefined();
    expect(read(undefined, 'Crate__c.Name')).toBeUndefined();
  });
});
