// The packed package, installed outside the repo, as a user runs it (docs/explanation/design/distribution.md). By default it is built and unpacked
// here; with NAPEX_CLI set to an installed napex folder, that install is tested instead.

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { cliArgs, put } from './cli-process.ts';

const repo = fileURLToPath(new URL('../../..', import.meta.url));

interface Manifest {
  dependencies: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

const manifestOf = (folder: string) => JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as Manifest;

/** Puts a package in a `node_modules` folder, as a link to where it is. */
function link(modules: string, name: string, folder: string): void {
  mkdirSync(dirname(join(modules, name)), { recursive: true });
  symlinkSync(folder, join(modules, name), 'junction');
}

/** Builds and packs the package, and unpacks it as `npm install` lays it out, with its declared dependencies linked from the repo's. */
function install(): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-installed-'));
  const out = execFileSync(process.execPath, [join(repo, 'scripts/build-package.mjs'), '--out', join(dir, 'dist')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const modules = join(dir, 'node_modules');
  mkdirSync(modules);
  execFileSync('tar', ['-xzf', out.trim().split('\n').pop()!, '-C', modules]);
  const installed = join(modules, '@napex/cli');
  mkdirSync(dirname(installed));
  renameSync(join(modules, 'package'), installed);
  const { dependencies, optionalDependencies } = manifestOf(installed);
  for (const name of Object.keys({ ...dependencies, ...optionalDependencies })) link(modules, name, join(repo, 'node_modules', name));
  return installed;
}

/** The installed package as `npm install --omit=optional` leaves it: beside its other dependencies only. */
function withoutOptional(from: string): string {
  const modules = join(mkdtempSync(join(tmpdir(), 'napex-lean-')), 'node_modules');
  const lean = join(modules, '@napex/cli');
  cpSync(from, lean, { recursive: true, filter: (path) => path !== join(from, 'node_modules') });
  const paths = createRequire(join(from, 'package.json')).resolve.paths('any')!;
  for (const name of Object.keys(manifestOf(from).dependencies)) link(modules, name, paths.map((p) => join(p, name)).find((p) => existsSync(p))!);
  return lean;
}

let installed: string;
beforeAll(() => {
  installed = process.env.NAPEX_CLI ? resolve(process.env.NAPEX_CLI) : install();
}, 120_000);

const ENV = { ...process.env, NAPEX_NO_RC: '1', NO_COLOR: '1' };

const run = (folder: string, cwd: string, args: string[]) => spawnSync(process.execPath, [...cliArgs(folder), ...args], { cwd, encoding: 'utf8', env: ENV, timeout: 30_000 });

const napex = (cwd: string, ...args: string[]) => run(installed, cwd, args);

function projectOf(classes: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-installed-project-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [name, body] of Object.entries(classes)) put(dir, `force-app/main/default/classes/${name}.cls`, body);
  return dir;
}

const testOf = (name: string, body: string) => `@IsTest class ${name} { @IsTest static void t() { ${body} } }`;

describe('the installed package', () => {
  it('passes and fails a test class as a clone does', () => {
    const dir = projectOf({
      PassTest: testOf('PassTest', "insert new Account(Name = 'x'); System.assertEquals(1, [SELECT COUNT() FROM Account]);"),
      FailTest: testOf('FailTest', 'System.assertEquals(1, 2);'),
    });
    const passed = napex(dir, 'test', 'PassTest');
    expect(passed.stderr).toBe('');
    expect(passed.stdout).toContain('1 pass · 0 fail');
    expect(passed.status).toBe(0);
    const failed = napex(dir, 'test', 'FailTest');
    expect(failed.stdout).toContain('Expected: 1, Actual: 2');
    expect(failed.status).toBe(1);
  });

  it('runs several classes on worker threads with --jobs', () => {
    const dir = projectOf(Object.fromEntries(['ATest', 'BTest', 'CTest'].map((n) => [n, testOf(n, 'System.assert(true);')])));
    const r = napex(dir, 'test', '--all', '--jobs', '2');
    expect(r.stderr).toBe('');
    expect(r.stdout).toContain('3 pass · 0 fail');
    expect(r.status).toBe(0);
  });

  // Apex allows 1,000 nested calls.
  const DEEP = 'public class Deep { public static Integer down(Integer n) { if (n == 0) { return 0; } return 1 + down(n - 1); } }';
  const deepTest = (name: string) => testOf(name, 'System.assertEquals(990, Deep.down(990));');

  it('recurses near the limit of Apex on the main thread and on a worker', () => {
    const dir = projectOf({ Deep: DEEP, DeepTest: deepTest('DeepTest'), DeeperTest: deepTest('DeeperTest') });
    const main = napex(dir, 'test', 'DeepTest');
    expect(main.stdout).toContain('1 pass · 0 fail');
    expect(main.status).toBe(0);
    const workers = napex(dir, 'test', '--all', '--jobs', '2');
    expect(workers.stdout).toContain('2 pass · 0 fail');
    expect(workers.status).toBe(0);
  });

  it('names the Node versions that work when started with an older one', () => {
    const older = "data:text/javascript,Object.defineProperty(process,'versions',{value:{...process.versions,node:'22.9.0'}})";
    const r = spawnSync(process.execPath, ['--import', older, ...cliArgs(installed), 'test', '--all'], { encoding: 'utf8' });
    expect(r.stderr).toBe('napex: Node.js 24 or newer is needed, and this is 22.9.0\n');
    expect(r.status).toBe(1);
  });

  it('serves a component and its files, runs its Apex and swaps a saved template', async () => {
    const dir = projectOf({ Greeter: "public class Greeter { @AuraEnabled public static String greet(String name) { return 'Hello ' + name; } }" });
    const bundle = 'force-app/main/default/lwc/hello';
    put(dir, `${bundle}/hello.js`, "import { LightningElement } from 'lwc';\nimport greet from '@salesforce/apex/Greeter.greet';\nexport default class Hello extends LightningElement { connectedCallback() { greet({ name: 'you' }); } }\n");
    put(dir, `${bundle}/hello.html`, '<template><lightning-button label="Before"></lightning-button></template>\n');

    const preview = spawn(process.execPath, [...cliArgs(installed), 'preview', 'hello', '--json'], { cwd: dir, env: ENV, stdio: ['ignore', 'pipe', 'inherit'] });
    let socket: WebSocket | undefined;
    try {
      const [first] = (await once(createInterface(preview.stdout), 'line')) as [string];
      const ready = JSON.parse(first) as { url: string; problems: unknown[] };
      expect(ready.problems).toEqual([]);
      const { origin } = new URL(ready.url);
      const info = (await (await fetch(`${origin}/api/component?name=hello`)).json()) as { url: string };
      // The page, its scripts, the engine, the base components, the design system, the logo and the compiled component.
      for (const path of ['/', '/ui/ui.js', '/ui/ui.css', '/ui/licenses.md', '/c/hello', '/frame/hello', '/client/frame.js', '/engine/lwc.js', '/engine/synthetic-shadow.js', '/slds/styles/salesforce-lightning-design-system.min.css', '/icon.svg', info.url]) {
        expect((await fetch(origin + path)).status, path).toBe(200);
      }
      const call = await fetch(`${origin}/api/call`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ className: 'Greeter', method: 'greet', args: { name: 'Napex' } }) });
      expect(await call.json()).toMatchObject({ outcome: { kind: 'result', value: 'Hello Napex' } });

      socket = new WebSocket(`${origin.replace('http', 'ws')}/api/events`);
      const hot = new Promise((done) => (socket!.onmessage = (e) => JSON.parse(String(e.data)).type === 'hot' && done(JSON.parse(String(e.data)))));
      await once(socket, 'open');
      put(dir, `${bundle}/hello.html`, '<template><lightning-button label="After"></lightning-button></template>\n');
      expect(await hot).toMatchObject({ type: 'hot', kind: 'template' });
    } finally {
      socket?.close();
      preview.kill('SIGINT');
      await once(preview, 'exit');
    }
  }, 60_000);

  it('without its optional dependencies, runs tests and says what `preview` needs', () => {
    const lean = withoutOptional(installed);
    const dir = projectOf({ PassTest: testOf('PassTest', 'System.assert(true);') });
    const tested = run(lean, dir, ['test', 'PassTest']);
    expect(tested.stderr).toBe('');
    expect(tested.stdout).toContain('1 pass · 0 fail');
    expect(tested.status).toBe(0);
    const previewed = run(lean, dir, ['preview']);
    expect(previewed.stderr).toMatch(/^napex: `napex preview` needs packages that are not installed: .*@lwc\/compiler.*lightning-base-components/);
    expect(previewed.stderr).toContain('--omit=optional');
    expect(previewed.stdout).toBe('');
    expect(previewed.status).toBe(1);
  });

  it('has no conformance commands, cases, recordings or test files', () => {
    // Its own files: a global install nests its dependencies inside it.
    const files = readdirSync(installed, { recursive: true }).map((f) => String(f).split(sep).join('/')).filter((f) => !/(^|\/)node_modules(\/|$)/.test(f));
    expect(files.filter((f) => /conformance|org-reader|__tests__|\.test\.|(^|\/)test\//.test(f))).toEqual([]);
    const r = napex(projectOf({}), 'conformance', 'check');
    expect(r.stderr).toContain('usage');
    expect(r.stderr).not.toContain('napex conformance');
    expect(r.status).toBe(2);
  });

  // npm's trusted publishing takes a package only from the repository its manifest names.
  it('names the public repo it is published from', () => {
    expect(manifestOf(installed)).toMatchObject({ repository: { type: 'git', url: 'git+https://github.com/napex-dev/napex.git' } });
  });

  it('has a README without relative links, which the package page on npm could not follow', () => {
    const readme = readFileSync(join(installed, 'README.md'), 'utf8');
    const targets = [...readme.matchAll(/(?:\]\(|(?:href|src|srcset)=")([^)"\s]+)/g)].map((m) => m[1]!);
    expect(targets.length).toBeGreaterThan(10);
    expect(targets.filter((t) => !/^(https?:|#)/.test(t))).toEqual([]);
  });

  it('carries its license and those of the code it vendors', () => {
    for (const file of ['LICENSE', 'packages/formula/LICENSE', 'packages/preview/src/recipes/LICENSE']) expect(readFileSync(join(installed, file), 'utf8'), file).toMatch(/license/i);
  });
});
