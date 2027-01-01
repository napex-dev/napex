import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { OrgConnection } from '../scratch-orgs/connection.ts';
import { openScratchOrg, recordUiCase, uiRouteOf, uiSessions, type Case, type ScratchOrg } from '@napex/conformance';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-uiapi-record-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function fakeOrg(name: string, log: string[], answer: (request: string) => { status: number; body: unknown }, users: object[] = []): OrgConnection {
  return {
    targetOrg: name,
    apiVersion: '68.0',
    async rest(path) {
      const request = decodeURIComponent(path);
      if (request.includes('FROM Organization')) return { records: [{ Id: '00D000000000001EAA', IsSandbox: true, TrialExpirationDate: '2027-01-18' }] };
      return { records: users };
    },
    async send(method, path, body) {
      const request = `${method} ${decodeURIComponent(path)}${body === undefined ? '' : ` ${JSON.stringify(body)}`}`;
      if (path === '/chatter/users/me') return { status: 200, body: { id: `005HF000000000${name.length}`, name: `${name} name` } };
      log.push(`${name}: ${request}`);
      return answer(request);
    },
    async soap(_api, body) {
      log.push(`${name}: apex ${body.replace(/<\/?\w+>/g, '')}`);
      return '<result><compiled>true</compiled><success>true</success></result>';
    },
  };
}

const opened = (connection: OrgConnection): Promise<ScratchOrg> => openScratchOrg(connection.targetOrg, async () => connection);

function caseOf(spec: object): Case {
  writeFileSync(join(dir, 'one.uiapi.json'), JSON.stringify(spec));
  return { kind: 'uiapi', id: 'uiapi/001-one.uiapi.json', path: join(dir, 'one.uiapi.json'), expectedPath: join(dir, 'one.expected.json'), variant: 'default', switched: [] };
}

describe('recording a UI API case', () => {
  it('makes the records, asks as the user, writes the status and body, and deletes the records', async () => {
    const log: string[] = [];
    const admin = await opened(fakeOrg('admin', log, (request) => (request.startsWith('POST /sobjects/Account') ? { status: 201, body: { id: '001000000000001AAA' } } : { status: 204, body: null })));
    const user = await opened(fakeOrg('user', log, () => ({ status: 403, body: [{ errorCode: 'NO', message: 'no' }] })));
    const c = caseOf({
      records: { account: { apiName: 'Account', fields: { Name: 'Sb' } } },
      user: { profile: 'Standard Platform User' },
      request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '@account', fields: ['Account.Name'] } },
    });
    const made = await recordUiCase(c, admin, async (choice) => (choice ? user : admin));
    expect(made).toEqual({ apiVersion: '68.0', records: { account: '001000000000001AAA' }, users: { running: 'admin name', case: 'user name' }, status: 403, body: [{ errorCode: 'NO', message: 'no' }] });
    expect(log).toEqual([
      'admin: POST /sobjects/Account {"Name":"Sb"}',
      'user: GET /ui-api/records/001000000000001AAA?fields=Account.Name',
      'admin: DELETE /sobjects/Account/001000000000001AAA',
      expect.stringContaining('Database.emptyRecycleBin'),
    ]);
  });

  it('asks the org for the Id of a record type a record names', async () => {
    const log: string[] = [];
    const admin = await opened(fakeOrg('admin', log, (request) => (request.startsWith('POST') ? { status: 201, body: { id: 'a00000000000001AAA' } } : { status: 204, body: null }), [{ Id: '012000000000001AAA' }]));
    const c = caseOf({ records: { it: { apiName: 'Sb_Parent__c', fields: { RecordTypeId: '@recordType:Sb_Parent__c.Sb Alpha' } } }, request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '@it', fields: [] } } });
    const recording = await recordUiCase(c, admin, async () => admin);
    expect(log[0]).toBe('admin: POST /sobjects/Sb_Parent__c {"RecordTypeId":"012000000000001AAA"}');
    expect(recording.records).toEqual({ 'recordType:Sb_Parent__c.Sb Alpha': '012000000000001AAA', it: 'a00000000000001AAA' });
  });

  it('deletes the record a createRecord made', async () => {
    const log: string[] = [];
    const admin = await opened(fakeOrg('admin', log, (request) => (request.startsWith('POST') ? { status: 201, body: { apiName: 'Account', id: '001000000000002AAA' } } : { status: 204, body: null })));
    await recordUiCase(caseOf({ request: { adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Account', fields: { Name: 'Sb' } } } } }), admin, async () => admin);
    expect(log.slice(0, 2)).toEqual(['admin: POST /ui-api/records {"apiName":"Account","fields":{"Name":"Sb"}}', 'admin: DELETE /sobjects/Account/001000000000002AAA']);
  });

  it('deletes the record a createRecord saved and then answered 404 for', async () => {
    const log: string[] = [];
    const admin = await opened(fakeOrg('admin', log, (request) => {
      return request.startsWith('POST') ? { status: 404, body: [] } : { status: 204, body: null };
    }, [{ Id: '001000000000002AAA' }]));
    await recordUiCase(caseOf({ request: { adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Account', fields: { Name: 'Sb' } } } } }), admin, async () => admin);
    expect(log.at(-2)).toContain('DELETE /sobjects/Account/001000000000002AAA');
  });

  it('says why a record could not be made', async () => {
    const admin = await opened(fakeOrg('admin', [], () => ({ status: 400, body: [{ message: 'Required fields are missing: [Name]' }] })));
    const c = caseOf({ records: { account: { apiName: 'Account', fields: {} } }, request: { adapter: 'lightning/uiRecordApi.getRecord', args: {} } });
    await expect(recordUiCase(c, admin, async () => admin)).rejects.toThrow('setting up @account: 400 [{"message":"Required fields are missing: [Name]"}]');
  });
});

describe('the UI API resource of a request', () => {
  const route = (name: string, args: object) => uiRouteOf({ adapter: `lightning/${name}`, args: args as never });

  it.each([
    ['uiRecordApi.getRecord', { recordId: 'a1', layoutTypes: ['Full'], modes: ['View'] }, { method: 'GET', path: '/ui-api/records/a1?layoutTypes=Full&modes=View' }],
    ['uiRecordApi.updateRecord', { recordInput: { fields: { Id: 'a1', Name: 'x' } } }, { method: 'PATCH', path: '/ui-api/records/a1', body: { fields: { Name: 'x' } } }],
    ['uiRecordApi.deleteRecord', { recordId: 'a1' }, { method: 'DELETE', path: '/ui-api/records/a1' }],
    ['uiObjectInfoApi.getPicklistValues', { recordTypeId: 'r1', fieldApiName: { objectApiName: 'Account', fieldApiName: 'Type' } }, { method: 'GET', path: '/ui-api/object-info/Account/picklist-values/r1/Type' }],
  ])('%s', (name, args, expected) => {
    expect(route(name, args)).toEqual(expected);
  });

  it('refuses an adapter or a parameter it has no resource for', () => {
    expect(() => route('recordPicker.search', {})).toThrow('the recorder has no UI API resource for lightning/recordPicker.search');
    expect(() => route('uiRecordApi.getRecord', { recordId: 'a1', other: 1 })).toThrow('lightning/uiRecordApi.getRecord: the recorder does not send other');
  });
});

describe('the session of a case user', () => {
  it('is the recording user without one, and one user per choice, made once in a run', async () => {
    const log: string[] = [];
    const admin = await opened(fakeOrg('admin', log, () => ({ status: 204, body: null })));
    const made: string[][] = [];
    const sessionFor = uiSessions(admin, {
      createUser: async (_org, pairs) => void made.push(pairs),
      connect: async (username) => fakeOrg(username, log, () => ({ status: 200, body: null })),
    });
    expect(await sessionFor(undefined)).toBe(admin);
    const first = await sessionFor({ profile: 'Standard Platform User', permissionSets: ['Sb_Conformance'] });
    expect(await sessionFor({ profile: 'Standard Platform User', permissionSets: ['Sb_Conformance'] })).toBe(first);
    expect(made).toHaveLength(1);
    expect(made[0]).toEqual(expect.arrayContaining([expect.stringMatching(/^username=sb-uiapi-[0-9a-f]{8}-1@00d000000000001eaa\.sb$/), 'profileName=Standard Platform User', 'permsets=Sb_Conformance', 'localeSidKey=en_US', 'timeZoneSidKey=America/Los_Angeles']));
  });
});
