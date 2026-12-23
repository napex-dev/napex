import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ApexCall, LiveOrg, UserChoice } from '@napex/project';
import { openProject } from '@napex/project';
import { inlineOrg, startPreview, type Logged, type Preview } from '../src/index.ts';
import { readStates, writeState } from '../src/states.ts';

const fixture = join(dirname(fileURLToPath(import.meta.url)), 'fixture');
const folder = mkdtempSync(join(tmpdir(), 'sbx-states-'));
cpSync(fixture, folder, { recursive: true });
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const file = (component: string, text: string) => {
  mkdirSync(join(folder, 'napex-preview'), { recursive: true });
  writeFileSync(join(folder, 'napex-preview', `${component}.json`), text);
};

/** What the org was asked, in order, with who it was asked as. */
const asked: string[] = [];
let user: UserChoice | undefined;
let queued = false;
const nobody = { id: '005000000000001AAA', username: 'me@example.com', name: 'Me', profile: 'System Administrator', customPermissions: [], userPermissions: [] };
const org: LiveOrg = {
  call(call: ApexCall) {
    asked.push(`${call.method} as ${user && 'profile' in user ? user.profile : 'default'}`);
    queued = call.method === 'enqueue';
    return { outcome: { kind: 'result', value: 'real' }, debug: [], warnings: [], ms: 1 };
  },
  uiCall(request) {
    asked.push(`${request.adapter} as ${user && 'profile' in user ? user.profile : 'default'}`);
    return { outcome: { kind: 'result', value: { id: 'real' } }, debug: [], warnings: [], ms: 1 };
  },
  runJobs() {
    asked.push(`jobs as ${user && 'profile' in user ? user.profile : 'default'}`);
    queued = false;
    return [];
  },
  get pendingJobs() {
    return queued;
  },
  reload() {},
  reset() {},
  records: () => [],
  objectOf: () => undefined,
  check: (name) => (name === 'Missing' ? { message: 'no class Missing' } : undefined),
  userChoices: () => ({ users: [], profiles: ['Standard User'], permissionSets: [], permissionSetGroups: [], roles: [] }),
  setUser(choice) {
    if (choice && 'profile' in choice && choice.profile === 'Nope') return { refused: 'no profile Nope' };
    user = choice;
    return { user: { ...nobody, profile: choice && 'profile' in choice ? choice.profile : nobody.profile } };
  },
  currentUser: () => ({ ...nobody, profile: user && 'profile' in user ? user.profile : nobody.profile }),
  setCalloutMock: () => undefined,
  calloutMocks: () => ['FakeCallout'],
};

describe('state files', () => {
  const problem = (text: string) => {
    file('format', text);
    return readStates(folder, 'format').problem;
  };

  it('says the line of what is wrong', () => {
    expect(problem('{\n  "states": {\n    "a": ,\n  }\n}')).toMatchObject({ line: 3 });
    expect(problem('{\n  "states": {\n    "a": {\n      "mocks": {\n        "A.b": { "eror": "x" }\n      }\n    }\n  }\n}')).toMatchObject({ line: 5, message: expect.stringContaining('unknown "eror"') });
    expect(problem('{\n "states": {\n  "a": { "user": {} }\n }\n}')).toMatchObject({ line: 3 });
    expect(problem('')).toBeDefined();
    expect(problem('[]')).toBeDefined();
  });

  it('writes one state and keeps the others, and leaves a broken file alone', () => {
    file('format', '{"states": {"a": {"recordId": "1"}}}');
    writeState(folder, 'format', 'b', { mocks: { 'A.b': { never: true } } });
    expect(Object.keys(readStates(folder, 'format').states)).toEqual(['a', 'b']);
    file('format', '{');
    expect(() => writeState(folder, 'format', 'c', {})).toThrow('mend it');
    expect(readFileSync(join(folder, 'napex-preview', 'format.json'), 'utf8')).toBe('{');
    rmSync(join(folder, 'napex-preview'), { recursive: true });
  });
});

describe('a preview with states', () => {
  let preview: Preview;
  const log: Logged[] = [];
  const post = async (route: string, body: unknown) => (await fetch(`${preview.url}/api/${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json() as Promise<any>;
  const call = (method: string, search = '', extra: object = {}) => post('call', { className: 'AccountController', method, args: {}, wire: true, page: { component: 'contactList', search }, ...extra });
  const scenario = async (search: string) => (await (await fetch(`${preview.url}/api/scenario?component=contactList&search=${encodeURIComponent(search)}`)).json()) as any;

  beforeAll(async () => {
    file(
      'contactList',
      JSON.stringify({
        states: {
          error: { mocks: { 'AccountController.getContacts': { error: 'Boom', delay: 40 } }, props: { heading: 'Broken' } },
          loading: { mocks: { 'accountcontroller.getcontacts': { never: true } } },
          typo: { mocks: { 'AccountController.getContact': { result: [] } } },
          limited: { user: { profile: 'Standard User' } },
        },
      }),
    );
    const lwc = join(folder, 'force-app/main/default/lwc/pickerDemo');
    mkdirSync(lwc, { recursive: true });
    writeFileSync(join(lwc, 'pickerDemo.js'), "import { LightningElement } from 'lwc';\nexport default class PickerDemo extends LightningElement {}\n");
    writeFileSync(join(lwc, 'pickerDemo.html'), '<template><lightning-record-picker></lightning-record-picker><lightning-record-form></lightning-record-form></template>\n');
    file('pickerDemo', JSON.stringify({ states: { builtIn: { mocks: { 'lightning/recordPicker.search': { result: [] }, 'lightning/uiRecordApi.getRecordUi': { never: true }, 'lightning/uiRecordApi.getRecords': { never: true } } } } }));
    preview = await startPreview({ open: () => openProject(folder), org: inlineOrg(org), onEntry: (e) => void log.push(e) });
  });
  afterAll(() => preview.close());

  it('answers a mocked call without the org, and the log says it is a mock', async () => {
    asked.length = 0;
    expect(await call('getContacts', '?state=error')).toMatchObject({ outcome: { kind: 'error', error: { body: { message: 'Boom' } } }, mocked: true, delay: 40 });
    expect(await call('getContacts', '?state=loading')).toMatchObject({ outcome: { kind: 'never' } });
    expect(await call('getContacts')).toMatchObject({ outcome: { kind: 'result', value: 'real' } });
    expect(asked).toEqual(['getContacts as default']);
    expect(log.filter((e) => e.type === 'call').map((e) => e.type === 'call' && !!e.mocked)).toEqual([true, true, false]);
  });

  it('asks the org for a UI API adapter that is not mocked, and answers one the preview lacks only when it is mocked', async () => {
    const adapter = { className: undefined, method: undefined, adapter: 'lightning/uiRecordApi.getRecord' };
    asked.length = 0;
    expect(await call('', '', adapter)).toMatchObject({ outcome: { kind: 'result', value: { id: 'real' } } });
    expect(asked).toEqual(['lightning/uiRecordApi.getRecord as default']);
    expect(await call('', '', { ...adapter, adapter: 'lightning/uiListsApi.getListUi' })).toMatchObject({ outcome: { kind: 'unmocked' } });
    const { draft } = await post('draft', { component: 'contactList', search: '', changes: { 'lightning/uiRecordApi.getRecord': { result: { id: '1' } } } });
    expect(await call('', `?draft=${draft}`, adapter)).toMatchObject({ outcome: { kind: 'result', value: { id: '1' } }, mocked: true });
  });

  it('runs each call as its own page’s user, and queued jobs as the one who queued them', async () => {
    asked.length = 0;
    await call('enqueue', '?profile=Standard+User');
    await call('getContacts');
    await call('getContacts', '?state=limited');
    expect(asked.slice(0, 3)).toEqual(['enqueue as Standard User', 'jobs as Standard User', 'getContacts as default']);
    expect(asked.at(-1)).toBe('getContacts as Standard User');
    expect(await call('getContacts', '?profile=Nope')).toMatchObject({ outcome: { kind: 'problem', message: 'no profile Nope' } });
  });

  it('keeps panel changes as a draft of the state, and saves only when asked', async () => {
    const path = join(folder, 'napex-preview', 'contactList.json');
    const before = readFileSync(path, 'utf8');
    const { draft } = await post('draft', { component: 'contactList', search: '?state=error', changes: { 'AccountController.getContacts': { result: [] } } });
    const search = `?state=error&draft=${draft}`;
    expect(await scenario(search)).toMatchObject({ unsaved: true, mocks: { 'AccountController.getContacts': { result: [] } } });
    expect(readFileSync(path, 'utf8')).toBe(before);
    // Back to what the state says leaves no draft.
    expect(await post('draft', { component: 'contactList', search, changes: { 'AccountController.getContacts': 'state' } })).toEqual({});
    expect(await post('save', { component: 'contactList', search: `${search}&recordId=001000000000001AAA`, name: 'empty', props: { heading: 'None' } })).toMatchObject({ state: 'empty' });
    expect(readStates(folder, 'contactList').states.empty).toMatchObject({ mocks: { 'AccountController.getContacts': { result: [] } }, props: { heading: 'None' }, recordId: '001000000000001AAA' });
  });

  it('lists the states of an unknown one, and warns of a mock nothing imports', async () => {
    expect(await preview.prepare('contactList', { state: 'nope' })).toEqual({ error: expect.stringContaining('it has error, loading, typo, limited') });
    const prepared = await preview.prepare('contactList', { state: 'typo' });
    expect('warnings' in prepared && prepared.warnings.join('\n')).toContain('does not import AccountController.getContact;');
    expect(await preview.prepare('contactList', { calloutMock: 'Nope' })).toEqual({ error: expect.stringContaining('FakeCallout') });
    expect((await scenario('?state=nope')).problem.message).toContain('it has');
  });

  it('turns off a state’s mock named in another case', async () => {
    const { draft } = await post('draft', { component: 'contactList', search: '?state=loading', changes: { 'AccountController.getContacts': null } });
    expect(draft).toBeDefined();
    expect((await scenario(`?state=loading&draft=${draft}`)).mocks).toEqual({});
    // The same mock as the state's, however its name is written, is no change of it.
    expect(await post('draft', { component: 'contactList', search: '?state=loading', changes: { 'AccountController.getContacts': { never: true } } })).toEqual({});
  });

  it('knows the adapters that built-in components call, and no other it does not import', async () => {
    const { warnings } = (await (await fetch(`${preview.url}/api/scenario?component=pickerDemo&search=`)).json()) as { warnings: string[] };
    expect(warnings).toEqual([expect.stringContaining('does not import lightning/uiRecordApi.getRecords;')]);
  });

  it('takes an empty user and callout mock in the URL as none, over a state that sets them', async () => {
    writeState(folder, 'contactList', 'both', { user: { profile: 'Standard User' }, calloutMock: 'FakeCallout' });
    expect(await scenario('?state=both')).toMatchObject({ user: { profile: 'Standard User' }, calloutMock: 'FakeCallout' });
    const none = await scenario('?state=both&user=&callout=');
    expect([none.user, none.calloutMock, none.unsaved]).toEqual([undefined, undefined, true]);
    asked.length = 0;
    await call('getContacts', '?state=both&user=&callout=');
    expect(asked).toEqual(['getContacts as default']);
    await post('save', { component: 'contactList', search: '?state=both&user=&callout=', name: 'neither', props: {} });
    expect(readStates(folder, 'contactList').states.neither).toEqual({});
  });

  it('runs no Apex and saves nothing when the URL’s unsaved mocks are gone', async () => {
    const path = join(folder, 'napex-preview', 'contactList.json');
    const before = readFileSync(path, 'utf8');
    const gone = { outcome: { kind: 'problem', message: expect.stringMatching(/unsaved mocks.*gone.*Revert/) } };
    asked.length = 0;
    for (const search of ['?draft=deadbeef0000', '?state=error&draft=deadbeef0000', '?state=nope&draft=deadbeef0000']) {
      expect(await call('getContacts', search)).toMatchObject(gone);
      expect(await call('', search, { className: undefined, method: undefined, adapter: 'lightning/uiRecordApi.getRecord' })).toMatchObject(gone);
      // Revert is offered.
      expect((await scenario(search)).unsaved).toBe(true);
    }
    // An earlier test's job timer may fire meanwhile; it is no call of these pages.
    expect(asked.filter((a) => !a.startsWith('jobs '))).toEqual([]);
    expect(await post('save', { component: 'contactList', search: '?state=error&draft=deadbeef0000', name: 'error', props: {} })).toEqual({ error: expect.stringContaining('gone') });
    expect(readFileSync(path, 'utf8')).toBe(before);
  });

  it('takes no new mock over unsaved ones that are gone', async () => {
    // A new draft would hold this change alone, and the other formerly mocked calls would run real Apex.
    const changes = { 'AccountController.getContacts': { result: [] } };
    expect(await post('draft', { component: 'contactList', search: '?state=error&draft=deadbeef0000', changes })).toEqual({ error: expect.stringMatching(/unsaved mocks.*gone.*Revert/) });
  });

  it('takes a hand edit, and reports a broken one with its line without falling over', async () => {
    const until = async (found: () => boolean) => {
      for (let i = 0; i < 100 && !found(); i++) await new Promise((done) => setTimeout(done, 30));
      expect(found()).toBe(true);
    };
    file('contactList', '{\n  "states": {\n    "error": nope\n  }\n}');
    await until(() => log.some((e) => e.type === 'compile' && e.line === 3 && e.file.endsWith('contactList.json')));
    expect(await call('getContacts', '?state=error')).toMatchObject({ outcome: { kind: 'problem' } });
    file('contactList', '{"states": {"error": {"mocks": {"AccountController.getContacts": {"error": "Mended"}}}}}');
    await until(() => log.some((e) => e.type === 'reload' && e.message.includes('contactList')));
    expect(await call('getContacts', '?state=error')).toMatchObject({ outcome: { kind: 'error', error: { body: { message: 'Mended' } } } });
  });
});
