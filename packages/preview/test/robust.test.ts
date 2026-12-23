// A preview that nothing in the project can freeze, end or walk out of: the org in its worker thread, saves of broken code, file routes, and what is checked before a URL is given out.

import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { get as httpGet } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openProject, readOrgData } from '@napex/project';
// @ts-expect-error a browser module, without types
import { valueOf } from '../src/client/values.js';
import { startPreview, workerOrg, type Logged, type Preview } from '../src/index.ts';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'napex-robust-')));
const source = join(root, 'force-app/main/default');
const here = dirname(fileURLToPath(import.meta.url));
cpSync(join(here, 'fixture'), root, { recursive: true });

const write = (file: string, text: string) => {
  mkdirSync(dirname(join(source, file)), { recursive: true });
  writeFileSync(join(source, file), text);
};

write(
  'classes/Slow.cls',
  `public with sharing class Slow {
  @AuraEnabled public static void forever() { insert new Account(Name = 'half done'); Integer i = 0; while (true) { i++; } }
  @AuraEnabled public static void recurses() { insert new Account(Name = 'half done'); spin(0); }
  static void spin(Integer depth) { for (;;) { try { again(); } catch (Exception e) {} finally { again(); } } }
  static void again() {}
  @AuraEnabled public static void naps() { for (Integer i = 0; i < 4; i++) System.enqueueJob(new Nap()); }
  @AuraEnabled public static Boolean stubborn() { return Pattern.matches('(a|a)*b', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!'); }
}`,
);

write('classes/Nap.cls', `public class Nap implements Queueable { public void execute(QueueableContext c) { Long wake = System.currentTimeMillis() + 1500; while (System.currentTimeMillis() < wake) {} } }`);

const entries: Logged[] = [];
let preview: Preview;

beforeAll(async () => {
  const org = workerOrg({ module: new URL('./org-module.ts', import.meta.url).href, data: { root } }, { slowAfter: 200, limit: 4000, grace: 1000 });
  preview = await startPreview({ open: () => openProject(root), org, onEntry: (e) => entries.push(e) });
}, 60_000);

afterAll(async () => {
  await preview.close();
  rmSync(root, { recursive: true, force: true });
});

const post = async (path: string, body: unknown): Promise<any> => (await fetch(preview.url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
const state = async (): Promise<any> => (await fetch(`${preview.url}/api/state`)).json();
const call = (className: string, method: string, args: Record<string, unknown> = {}) => post('/api/call', { className, method, args });
const records = async (): Promise<string[]> => ((await (await fetch(`${preview.url}/api/records?sobject=Account`)).json()) as any).records.map((r: any) => r.name);

async function until(test: () => boolean | Promise<boolean>) {
  for (let i = 0; i < 400 && !(await test()); i++) await new Promise((done) => setTimeout(done, 25));
  expect(await test()).toBe(true);
}

/** The status of a path as written: `fetch` would resolve its dots before sending it. */
const rawStatus = (path: string) =>
  new Promise<number>((done) => {
    const { port } = new URL(preview.url);
    httpGet({ host: '127.0.0.1', port, path }, (res) => {
      res.resume();
      done(res.statusCode!);
    });
  });

const accountId = () => readOrgData(openProject(root), join(root, 'seed')).records.find((r) => r.sobject === 'Account')!.id;

describe('the org in a worker thread', () => {
  it('answers while Apex runs on, and a stop rolls only that call back', async () => {
    expect((await call('AccountController', 'rename', { accountId: accountId(), name: 'Kept' })).outcome.kind).toBe('result');
    for (const method of ['forever', 'recurses']) {
      const answer = call('Slow', method);
      await until(async () => !!(await state()).running);
      const { run } = (await state()).running;
      expect(entries.some((e) => e.type === 'running' && e.run === run)).toBe(true);
      await post('/api/stop', { run });
      expect((await answer).outcome).toEqual({ kind: 'stopped', message: expect.stringMatching(/^stopped by you; nothing it changed was kept/) });
      const names = await records();
      expect(names).toContain('Kept');
      expect(names).not.toContain('half done');
    }
  }, 30_000);

  it('stops a call by itself after the limit', async () => {
    expect((await call('Slow', 'forever')).outcome.message).toMatch(/^stopped after 4 seconds/);
    expect(await records()).toContain('Kept');
  }, 30_000);

  it('holds each queued job to the limit by itself, not all of them together', async () => {
    const jobs = () => entries.filter((e) => e.type === 'job' && e.name.startsWith('Nap'));
    expect((await call('Slow', 'naps')).outcome.kind).toBe('result');
    await until(() => jobs().length === 4);
    expect(jobs().map((e) => e.type === 'job' && e.outcome.kind)).toEqual(['result', 'result', 'result', 'result']);
  }, 30_000);

  it('ends a thread that does not answer the stop, and says the data went back to the seed', async () => {
    const answer = call('Slow', 'stubborn');
    await until(async () => !!(await state()).running);
    await post('/api/stop', { run: (await state()).running.run });
    expect((await answer).outcome).toEqual({ kind: 'stopped', message: expect.stringContaining('the data went back to the seed') });
    expect(await records()).not.toContain('Kept');
  }, 30_000);
});

describe('file routes', () => {
  it('serve nothing outside their folders, however the dots are written', async () => {
    writeFileSync(join(root, 'secret.js'), 'export default 1;');
    const up = '%2e%2e%2f'.repeat(20);
    const secret = encodeURIComponent(join(root, 'secret.js').slice(1));
    const paths = [
      // The bundle's name climbs to a folder of the disk's root, and the rest of the path is any file below that.
      `/m/l/${up}${root.split('/')[1]}/${root.split('/').slice(2).join('/')}/secret.js`,
      `/m/l/%2e%2e/${up}${secret}`,
      `/m/l/card/${up}${secret}`,
      `/m/c/accountCard/${up}${secret}`,
      `/m/o/unavailable/${up}${secret}`,
      `/m/o/%2e%2e/${up}${secret}`,
      `/client/${up}${secret}`,
      `/slds/${up}${secret}`,
      `/resource/logo/${up}${secret}`,
      `/m/l/%2e%2e%2f%2e%2e/package.json`,
      `/engine/constructor`,
      `/client/%`,
    ];
    for (const path of paths) expect([path, await rawStatus(path)]).toEqual([path, 404]);
  });
});

describe('a save of broken code', () => {
  const page = () => readFileSync(join(source, 'lwc/gapDemo/gapDemo.js'), 'utf8');
  const problems = async (): Promise<any[]> => (await state()).problems;

  it('never ends the server, whatever it imports', async () => {
    const good = page();
    for (const specifier of ['lightning', 'lightning/', 'lightning/..', 'c', '@salesforce', '']) {
      write('lwc/gapDemo/gapDemo.js', `import x from '${specifier}';\n${good}`);
      await new Promise((done) => setTimeout(done, 150));
      expect((await fetch(`${preview.url}/api/ping`)).status).toBe(200);
    }
    write('lwc/gapDemo/gapDemo.js', good);
    await until(async () => !(await problems()).length);
  });

  it('forgets a missing module once it is there, and says which components load the broken file', async () => {
    write('lwc/parent/parent.html', '<template><c-later></c-later></template>');
    write('lwc/parent/parent.js', `import { LightningElement } from 'lwc';\nexport default class Parent extends LightningElement {}`);
    await until(async () => (await problems()).some((p) => p.message.includes('c/later')));
    expect((await problems())[0].loadedBy).toEqual(['parent']);
    write('lwc/later/later.html', '<template>here</template>');
    write('lwc/later/later.js', `import { LightningElement } from 'lwc';\nexport default class Later extends LightningElement {}`);
    await until(async () => !(await problems()).length);
  });
});

describe('@api properties', () => {
  it('reads text as true, false, null, a number or JSON when the source says no type', () => {
    expect(['false', 'true', 'null', '-2.5', '[1]', '{"a":1}', '007', 'Acme', ''].map((t) => valueOf(t, 'unknown'))).toEqual([false, true, null, -2.5, [1], { a: 1 }, '007', 'Acme', '']);
    expect(valueOf('false', 'string')).toBe('false');
  });

  it('types a negative number, getters and setters, and a TypeScript component', async () => {
    write('lwc/typed/typed.js', `import { LightningElement, api } from 'lwc';
export default class Typed extends LightningElement {
  @api offset = -1;
  @api get title() { return this._t; }
  set title(v) { this._t = v; }
  get only() { return 1; }
  @api set only(v) {}
}`);
    write('lwc/typed/typed.html', '<template></template>');
    write('lwc/scripted/scripted.ts', `import { LightningElement, api } from 'lwc';
export default class Scripted extends LightningElement {
  @api count: number;
  @api open: boolean = false;
}`);
    write('lwc/scripted/scripted.html', '<template></template>');
    const props = async (name: string) => (await (await fetch(`${preview.url}/api/component?name=${name}`)).json() as any).props;
    await until(async () => (await props('scripted'))?.length === 2 && (await props('typed'))?.length === 3);
    expect(await props('typed')).toEqual([{ name: 'offset', type: 'number', default: '-1' }, { name: 'title', type: 'unknown' }, { name: 'only', type: 'unknown' }]);
    expect(await props('scripted')).toEqual([{ name: 'count', type: 'number' }, { name: 'open', type: 'boolean', default: 'false' }]);
    expect((await post('/api/prepare', { name: 'scripted', state: {} })).problems).toEqual([]);
    rmSync(join(source, 'lwc/typed'), { recursive: true });
    rmSync(join(source, 'lwc/scripted'), { recursive: true });
  });
});

describe('what is checked before a URL is given out', () => {
  it('names what is broken in the component, its children and the Apex it imports', async () => {
    write('classes/Broken.cls', 'public class Broken { @AuraEnabled public static Integer n() { return missing; } }');
    write('lwc/child/child.js', `import { LightningElement } from 'lwc';\nimport n from '@salesforce/apex/Broken.n';\nexport default class Child extends LightningElement {}`);
    write('lwc/child/child.html', '<template><c-nothere></c-nothere></template>');
    write('lwc/holder/holder.js', `import { LightningElement, api } from 'lwc';\nexport default class Holder extends LightningElement { @api heading; }`);
    write('lwc/holder/holder.html', '<template><c-child></c-child></template>');
    await until(async () => !!(await post('/api/prepare', { name: 'holder', state: {} })).state);
    await until(async () => (await post('/api/prepare', { name: 'holder', state: {} })).problems.length === 2);
    const prepared = await post('/api/prepare', { name: 'holder', state: { props: { headnig: 'x' }, recordId: '001000000000000AAA' } });
    expect(prepared.problems.map((p: any) => basename(p.file))).toEqual(['child.html', 'Broken.cls']);
    expect(prepared.warnings).toEqual([expect.stringContaining("no @api property 'headnig'; it has heading"), expect.stringContaining('no record 001000000000000AAA')]);
    rmSync(join(source, 'lwc/holder'), { recursive: true });
    rmSync(join(source, 'lwc/child'), { recursive: true });
  });

  it("takes the object of a record from the data, and refuses what there is nothing to show of", async () => {
    expect(await post('/api/prepare', { name: 'accountCard', state: { recordId: accountId() } })).toMatchObject({ state: { objectApiName: 'Account' }, warnings: [] });
    expect(await post('/api/prepare', { name: 'format', state: {} })).toEqual({ error: expect.stringContaining('a module without markup') });
    expect(await post('/api/prepare', { name: 'nothing', state: {} })).toEqual({ error: expect.stringContaining('no component nothing') });
  });
});
