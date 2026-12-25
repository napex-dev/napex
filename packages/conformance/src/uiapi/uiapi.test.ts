import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkCase, listCases } from '@napex/conformance';
import { askPreview } from './uiapi-case.ts';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-uiapi-'));
  mkdirSync(join(dir, 'uiapi'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function written(spec: object, recording?: object) {
  writeFileSync(join(dir, 'uiapi', '001-one.uiapi.json'), JSON.stringify(spec));
  if (recording) writeFileSync(join(dir, 'uiapi', '001-one.expected.json'), JSON.stringify(recording));
  return listCases(undefined, dir)[0]!;
}

const missing = { request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '001000000000000AAA', fields: ['Account.Name'] } } };
const notFound = { apiVersion: '68.0', records: {}, status: 404, body: [{ errorCode: 'NOT_FOUND', message: 'The requested resource does not exist' }] };

const read = {
  records: { account: { apiName: 'Account', fields: { Name: 'Sb Read' } } },
  request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '@account', fields: ['Account.Name', 'Account.CreatedDate'] } },
};
const answered = (name: string) => ({
  apiVersion: '68.0',
  records: { account: '001HF00000RIJPzYAP' },
  status: 200,
  body: {
    apiName: 'Account',
    childRelationships: {},
    eTag: 'eb986bead8f7c0b5df757f2404391d91',
    fields: { CreatedDate: { displayValue: '1/2/2026, 11:05 PM', value: '2026-01-03T07:05:00.000Z' }, Name: { displayValue: null, value: name } },
    id: '001HF00000RIJPzYAP',
    lastModifiedById: '005HF000006Z2LFYA0',
    lastModifiedDate: '2026-01-03T07:05:00.000Z',
    recordTypeId: '012000000000000AAA',
    recordTypeInfo: null,
    systemModstamp: '2026-01-03T07:05:00.000Z',
    weakEtag: 1798115732000,
  },
});

describe('a UI API case', () => {
  it('is listed with the other cases', () => {
    expect(written(missing)).toMatchObject({ kind: 'uiapi', id: 'uiapi/001-one.uiapi.json', expectedPath: join(dir, 'uiapi', '001-one.expected.json') });
  });

  it('is unrecorded until the org has answered it', () => {
    expect(checkCase(written(missing)).status).toBe('unrecorded');
  });

  it('passes when the preview answers the recorded status and body', () => {
    expect(checkCase(written(missing, notFound))).toMatchObject({ status: 'pass' });
  });

  it('says which status and which value differ', () => {
    expect(checkCase(written(missing, { ...notFound, status: 403 }))).toMatchObject({ status: 'fail', diff: ['status: expected 403, got 404'] });
  });

  it('masks ids, the times of the run and the etags, and names the path of a difference', () => {
    expect(checkCase(written(read, answered('Sb Read')))).toMatchObject({ status: 'pass' });
    expect(checkCase(written(read, answered('Other')))).toMatchObject({ status: 'fail', diff: ['body.fields.Name.value: expected "Other", got "Sb Read"'] });
  });

  it('masks the name of the running user, which is the org\'s', () => {
    const owned = { records: read.records, request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '@account', fields: ['Account.Owner.Name'] } } };
    const recording = { ...answered('Sb Read'), users: { running: 'Org Admin' } };
    const owner = { displayValue: 'Org Admin', value: { fields: { Name: { displayValue: null, value: 'Org Admin' } } } };
    const outcome = checkCase(written(owned, { ...recording, body: { ...recording.body, fields: { Owner: owner } } })) as { diff: string[] };
    expect(outcome.diff.filter((line) => /Owner\.(displayValue|value\.fields\.Name)/.test(line))).toEqual([]);
  });

  it('asks as the user of the case', () => {
    expect(checkCase(written({ ...missing, user: { profile: 'Sb Nobody' } }, notFound))).toMatchObject({ status: 'fail', diff: ['the user of the case: no profile Sb Nobody in the project'] });
  });

  it('stops with the Gap of the preview', () => {
    const gap = { request: { adapter: 'lightning/uiRecordApi.getNothing', args: {} } };
    expect(checkCase(written(gap, notFound))).toMatchObject({ status: 'not-implemented', feature: 'lightning/uiRecordApi.getNothing is not supported in preview' });
  });
});

describe('the refs of a UI API case', () => {
  const owner = { request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '@it', fields: ['Account.OwnerId'] } }, records: { it: { apiName: 'Account', fields: { Name: 'Sb', OwnerId: '@runningUser' } } } };

  it('hold the Id of the running user', () => {
    const previewed = askPreview(owner) as unknown as { records: { [ref: string]: string }; answer: { body: { fields: { OwnerId: { value: string } } } } };
    expect(previewed.answer.body.fields.OwnerId.value).toBe(previewed.records.runningUser);
  });

  it('name a record type the request asks about', () => {
    const asked = { request: { adapter: 'lightning/uiObjectInfoApi.getPicklistValues', args: { recordTypeId: '@recordType:Sb_UiData__c.Sb_UiSome', fieldApiName: 'Sb_UiData__c.Kind__c' } } };
    expect(askPreview(asked)).toMatchObject({ answer: { status: 200, body: { values: [{ value: 'car' }, { value: 'bike' }] } } });
  });
});
