import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findComponents, moduleServer, propsOf, type CompileProblem, type Facts } from './index.ts';

const fixture = fileURLToPath(new URL('../../test/fixture/force-app', import.meta.url));
const own = mkdtempSync(join(tmpdir(), 'napex-compile-'));
afterAll(() => rmSync(own, { recursive: true, force: true }));

const write = (file: string, text: string) => {
  const path = join(own, 'lwc', file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
write('typed/typed.js', `import { LightningElement, api } from 'lwc';
export default class Typed extends LightningElement {
  @api offset = -1;
  @api get title() { return this._t; }
  set title(v) { this._t = v; }
  get only() { return 1; }
  @api set only(v) {}
}`);
write('scripted/scripted.ts', `import { LightningElement, api } from 'lwc';
export default class Scripted extends LightningElement {
  @api count: number;
  @api open: boolean = false;
}`);
write('broken/broken.js', `import { LightningElement } from 'lwc';\nimport later from 'c/later';\nexport default class Broken extends LightningElement {}`);

const facts: Facts = { label: (name) => (name === 'c.Account_Card_Title' ? 'Account overview' : undefined), resource: () => undefined, userId: '005000000000001AAA', hasCustomPermission: () => false, i18n: {} };
const components = findComponents([fixture, own]);
const reported: CompileProblem[] = [];
const modules = moduleServer({ components: () => components, facts: () => facts, cacheDir: join(own, 'cache'), broken: (problem) => reported.push(problem) });
beforeAll(async () => void (await modules.ready));

const serve = (url: string) => modules.serve(new URL(url, 'http://preview'))!.code;
const imported = (code: string, matching: RegExp) => [...code.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)].map((m) => m[1]!).find((url) => matching.test(url))!;
const dir = (name: string) => components.get(name)!.dir;

describe('compiling a component', () => {
  it('serves compiled modules with every import a URL, and generates the @salesforce ones', () => {
    const code = serve(modules.urlOf('accountCard')!);
    const specifiers = [...code.matchAll(/^import [^'"]*["']([^"']+)["']/gm)].map((m) => m[1]!);
    expect(specifiers.filter((s) => !s.startsWith('/'))).toEqual([]);
    expect(serve(imported(code, /Account_Card_Title/))).toBe('export default "Account overview";');
    expect(serve(imported(code, /schema/))).toContain('{"objectApiName":"Account","fieldApiName":"Name"}');
    expect(serve(imported(code, /apex\/AccountController.getAccount/))).toContain('apexMethod("AccountController", "getAccount")');
    const template = serve(imported(code, /accountCard\.html/));
    expect(serve(imported(template, /card\/card\.js/))).toContain('LightningCard');
  });

  it('stands in for what is not there, as a Gap', () => {
    const code = serve(modules.urlOf('gapDemo')!);
    expect(serve(imported(code, /uiRecordApi/))).toContain('export const getRecord = gapAdapter("lightning/uiRecordApi.getRecord")');
    const template = serve(imported(code, /gapDemo\.html/));
    expect(serve(imported(template, /inputRichText/))).toContain('return "lightning-input-rich-text"');
    expect(serve('/m/o/unavailable/unavailable.js')).toContain('/client/runtime.js');
  });

  it('gives a changed file a new URL, and only a project file', () => {
    const file = join(dir('accountCard'), 'accountCard.js');
    const { from, to } = modules.bump(file)!;
    expect([from === modules.urlOf('accountCard'), to]).toEqual([false, modules.urlOf('accountCard')]);
    expect(modules.bump('/nowhere/else.js')).toBeUndefined();
  });

  it('says the file and what is wrong, for a check and for what a page loads', () => {
    expect(modules.checkBundle(dir('accountCard'))).toEqual([]);
    const problem = { file: join(dir('broken'), 'broken.js'), message: expect.stringContaining('c/later') };
    expect(modules.checkBundle(dir('broken'))).toEqual([problem]);
    expect(() => serve(modules.urlOf('broken')!)).toThrow('c/later');
    expect(reported).toEqual([problem]);
  });

  it('types a negative number, getters and setters, and a TypeScript component', () => {
    const props = (name: string) => propsOf(components.get(name)!).props;
    expect(props('typed')).toEqual([{ name: 'offset', type: 'number', default: '-1' }, { name: 'title', type: 'unknown' }, { name: 'only', type: 'unknown' }]);
    expect(props('scripted')).toEqual([{ name: 'count', type: 'number' }, { name: 'open', type: 'boolean', default: 'false' }]);
  });

  it('types the @api properties from the source and the meta file', () => {
    expect(propsOf(components.get('accountCard')!)).toMatchObject({
      record: { recordId: true },
      props: [
        { name: 'heading', type: 'string', label: 'Heading' },
        { name: 'showContacts', type: 'boolean', default: 'false', label: 'Show contacts' },
      ],
    });
  });
});
