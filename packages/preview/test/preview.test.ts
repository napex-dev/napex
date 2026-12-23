import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openProject, type ApexCall, type LiveOrg } from '@napex/project';
import { componentUrl, findRunning, inlineOrg, startPreview, type Logged, type Preview } from '../src/index.ts';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'napex-preview-')));
const source = join(root, 'force-app/main/default');
cpSync(join(dirname(fileURLToPath(import.meta.url)), 'fixture'), root, { recursive: true });

const calls: ApexCall[] = [];
let reloads = 0;
let queued = 0;
const org: LiveOrg = {
  call(call) {
    calls.push(call);
    if (call.method === 'rename') queued++;
    return { outcome: { kind: 'result', value: { Name: 'Acme' } }, debug: [], warnings: [], ms: 1 };
  },
  uiCall: () => ({ outcome: { kind: 'result', value: null }, debug: [], warnings: [], ms: 1 }),
  runJobs() {
    const ran = queued;
    queued = 0;
    return Array.from({ length: ran }, () => ({ name: 'Audit (Queueable)', outcome: { kind: 'result' as const, value: null }, debug: [], warnings: [], ms: 1 }));
  },
  get pendingJobs() {
    return queued > 0;
  },
  reload: () => void reloads++,
  reset: () => {},
  records: () => [{ id: '001000000000001AAA', name: 'Acme' }],
  objectOf: (id) => (id === '001000000000001AAA' ? 'Account' : undefined),
  check: () => undefined,
  userChoices: () => ({ users: [], profiles: [], permissionSets: [], permissionSetGroups: [], roles: [] }),
  setUser: () => ({ user: { id: '005000000000001AAA', username: 'me@example.com', name: 'Me', profile: 'System Administrator', customPermissions: [], userPermissions: [] } }),
  currentUser: () => ({ id: '005000000000001AAA', username: 'me@example.com', name: 'Me', profile: 'System Administrator', customPermissions: [], userPermissions: [] }),
  setCalloutMock: () => undefined,
  calloutMocks: () => [],
};

const entries: Logged[] = [];
let preview: Preview;
let socket: WebSocket;
const pushed: any[] = [];

beforeAll(async () => {
  preview = await startPreview({ open: () => openProject(root), org: inlineOrg(org), onEntry: (e) => entries.push(e) });
  socket = new WebSocket(`${preview.url.replace('http', 'ws')}/api/events`);
  socket.onmessage = (e) => pushed.push(JSON.parse(String(e.data)));
  await new Promise((done) => (socket.onopen = done));
});

afterAll(async () => {
  socket.close();
  await preview.close();
  rmSync(root, { recursive: true, force: true });
});

const get = (path: string) => fetch(preview.url + path);
const text = async (path: string) => (await get(path)).text();
const post = (path: string, body: unknown) => fetch(preview.url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const lastOf = <T extends { type: string }>(list: T[], type: string): T | undefined => list.filter((item) => item.type === type).at(-1);

/** The URL a module's code imports `specifier`'s stand-in from. */
const imported = (code: string, matching: RegExp) => [...code.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)].map((m) => m[1]!).find((url) => matching.test(url))!;

async function until(test: () => boolean) {
  for (let i = 0; i < 200 && !test(); i++) await new Promise((done) => setTimeout(done, 25));
  expect(test()).toBe(true);
}

/** Saves a changed file and waits for what the preview tells its pages. */
async function save(file: string, from: string, to: string) {
  const path = join(source, file);
  const before = readFileSync(path, 'utf8');
  expect(before).toContain(from);
  pushed.length = 0;
  writeFileSync(path, before.replace(from, to));
  await until(() => pushed.some((m) => m.type === 'problems'));
  await new Promise((done) => setTimeout(done, 30));
  return pushed.filter((m) => m.type !== 'log' && m.type !== 'problems');
}

describe('component preview', () => {
  it('serves the sanitizer of `lwc:inner-html` the module it sanitizes with', async () => {
    const url = imported(await text('/client/sanitize.js'), /purify/);
    expect((await get(url)).status).toBe(200);
  });

  it('lists the components, a module without markup marked as one', async () => {
    const { components } = (await (await get('/api/components')).json()) as { components: { name: string; visual: boolean }[] };
    expect(components.map((c) => [c.name, c.visual])).toEqual([['accountCard', true], ['contactList', true], ['format', false], ['gapDemo', true]]);
    expect(preview.components).toEqual(['accountCard', 'contactList', 'gapDemo']);
  });

  it('serves the icon from the repo, so there is one copy of it', async () => {
    const icon = await get('/icon.svg');
    expect(icon.headers.get('content-type')).toBe('image/svg+xml');
    expect(await icon.text()).toContain('aria-label="Napex"');
  });

  it('types the @api properties from the source and the meta file', async () => {
    const info = (await (await get('/api/component?name=accountCard')).json()) as any;
    expect(info.record.recordId).toBe(true);
    expect(info.objects).toEqual(['Account']);
    expect(info.props).toEqual([
      { name: 'heading', type: 'string', label: 'Heading' },
      { name: 'showContacts', type: 'boolean', default: 'false', label: 'Show contacts' },
    ]);
  });

  it('serves compiled modules with every import a URL, and generates the @salesforce ones', async () => {
    const info = (await (await get('/api/component?name=accountCard')).json()) as any;
    const code = await text(info.url);
    const specifiers = [...code.matchAll(/^import [^'"]*["']([^"']+)["']/gm)].map((m) => m[1]!);
    expect(specifiers.filter((s) => !s.startsWith('/'))).toEqual([]);
    expect(await text(imported(code, /Account_Card_Title/))).toBe('export default "Account overview";');
    expect(await text(imported(code, /schema/))).toContain('{"objectApiName":"Account","fieldApiName":"Name"}');
    expect(await text(imported(code, /apex\/AccountController.getAccount/))).toContain('apexMethod("AccountController", "getAccount")');
    const template = await text(imported(code, /accountCard\.html/));
    expect(await text(imported(template, /card\/card\.js/))).toContain('LightningCard');
    expect((await get('/resource/logo')).headers.get('content-type')).toBe('image/svg+xml');
  });

  it('stands in for what is not there, as a Gap', async () => {
    const info = (await (await get('/api/component?name=gapDemo')).json()) as any;
    const code = await text(info.url);
    expect(await text(imported(code, /uiRecordApi/))).toContain('export const getRecord = gapAdapter("lightning/uiRecordApi.getRecord")');
    const template = await text(imported(code, /gapDemo\.html/));
    expect(await text(imported(template, /inputRichText/))).toContain('return "lightning-input-rich-text"');
    const box = await text('/m/o/unavailable/unavailable.js');
    expect(box).toContain('/client/runtime.js');
  });

  it('answers calls from the org, logs them and runs the jobs they queue', async () => {
    const report = await (await post('/api/call', { className: 'AccountController', method: 'rename', args: { name: 'x' } })).json();
    expect(report).toMatchObject({ outcome: { kind: 'result' } });
    expect(calls.at(-1)).toEqual({ className: 'AccountController', method: 'rename', args: { name: 'x' }, wire: false });
    await until(() => entries.some((e) => e.type === 'job'));
    expect(pushed.some((m) => m.type === 'log' && m.entry.type === 'call')).toBe(true);
  });

  it('logs what a page reports, but no call it claims', async () => {
    await post('/api/log', { type: 'toast', variant: 'success', title: 'Saved', message: '' });
    await post('/api/log', { type: 'call', method: 'Fake.it' });
    expect(entries.at(-1)).toMatchObject({ type: 'toast', title: 'Saved' });
  });

  it('refuses a foreign Host or Origin', async () => {
    const status = (headers: Record<string, string>) =>
      new Promise<number>((done) => request(`${preview.url}/api/components`, { headers }, (res) => done(res.statusCode!)).end());
    expect(await status({})).toBe(200);
    expect(await status({ host: 'evil.example:80' })).toBe(403);
    expect(await status({ origin: 'http://evil.example' })).toBe(403);
    expect(await status({ 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'no-cors' })).toBe(403);
  });

  it('keeps a component for a template or stylesheet save and restarts it for a JavaScript one', async () => {
    expect(await save('lwc/accountCard/accountCard.css', '#032d60', '#000000')).toMatchObject([{ type: 'hot', kind: 'style' }]);
    expect(await save('lwc/accountCard/accountCard.html', 'Clicked', 'Pressed')).toMatchObject([{ type: 'hot', kind: 'template' }]);
    expect(await save('lwc/accountCard/accountCard.js', 'clicks += 1', 'clicks += 2')).toEqual([{ type: 'restart' }]);
  });

  it('reloads the org for an Apex save and fetches the wires again', async () => {
    const before = reloads;
    expect(await save('classes/AccountController.cls', 'ORDER BY Name', 'ORDER BY Title')).toEqual([{ type: 'wires' }]);
    expect(reloads).toBe(before + 1);
  });

  it('shows a compile error with file, line and code until a good save', async () => {
    expect(await save('lwc/accountCard/accountCard.js', 'clicks += 2', 'clicks += ')).toEqual([]);
    expect(lastOf(entries, 'compile')).toMatchObject({ line: expect.any(Number), code: expect.stringContaining('clicks += ') });
    const problems = () => lastOf(pushed, 'problems')!.problems;
    expect(problems()).toHaveLength(1);
    await save('lwc/accountCard/accountCard.js', 'clicks += ', 'clicks += 1');
    expect(problems()).toEqual([]);
    await save('classes/AccountController.cls', 'ORDER BY Title', 'ORDER BY Title ;;(');
    expect(problems()[0].file).toContain('AccountController.cls');
    await save('classes/AccountController.cls', 'ORDER BY Title ;;(', 'ORDER BY Title');
    expect(problems()).toEqual([]);
  });

  it('is found by a second command for the same project', async () => {
    expect(await findRunning(root)).toMatchObject({ url: preview.url });
    expect(await findRunning(join(root, 'elsewhere'))).toBeUndefined();
    expect(componentUrl(preview.url, 'accountCard', { recordId: '001', props: { heading: 'A b' }, width: 375 })).toBe(`${preview.url}/c/accountCard?recordId=001&p.heading=A+b&width=375`);
    expect(componentUrl(preview.url, 'accountCard', { width: 375, host: 'modal', slds: 2 })).toBe(`${preview.url}/c/accountCard?width=375&host=modal&slds=2`);
    expect(componentUrl(preview.url, 'accountCard', { host: 'page', slds: 1 })).toBe(`${preview.url}/c/accountCard?host=page&slds=1`);
  });

  it('warns of SLDS 2 without its package, and keeps it in the state', async () => {
    expect(await preview.prepare('accountCard', { slds: 2 })).toMatchObject({ state: { slds: 2 }, warnings: [expect.stringContaining('@salesforce-ux/design-system-2')] });
    expect(await preview.prepare('accountCard', { slds: 1 })).toMatchObject({ warnings: [] });
  });
});
