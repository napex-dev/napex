import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COMMANDS } from '../src/commands.ts';
import { checkCommand } from '../src/commands/check.ts';
import { CliError, invocationOf } from '../src/invocation.ts';
import { put } from './cli-process.ts';
import { folderRetriever } from './folder-retriever.ts';

const project = (files: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), 'napex-fetch-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
};
/** The org, as a folder the fake retriever serves; no org is ever reached. */
const org = () =>
  project({
    'src/main/default/classes/Other.cls': `public class Other { public String hi() { return System.Label.Nope; } }`,
    'src/main/default/classes/Other.cls-meta.xml': '<ApexClass xmlns="http://soap.sforce.com/2006/04/metadata"><apiVersion>68.0</apiVersion></ApexClass>',
    'src/main/default/labels/CustomLabels.labels-meta.xml': `<CustomLabels xmlns="http://soap.sforce.com/2006/04/metadata"><labels><fullName>Nope</fullName><language>en_US</language><protected>false</protected><shortDescription>x</shortDescription><value>v</value></labels></CustomLabels>`,
  }) + '/src';

let logged: string[];
beforeEach(() => {
  process.env.NAPEX_CACHE_DIR = mkdtempSync(join(tmpdir(), 'napex-fetch-cache-'));
  logged = [];
  vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => void logged.push(a.join(' ')));
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.NAPEX_CACHE_DIR;
  process.exitCode = undefined;
});

/** `napex check <args>` in `cwd` with the org a folder: the command function itself, with an injected retriever. */
async function check(cwd: string, fake: string, ...args: string[]): Promise<{ stdout: string; status: number }> {
  const command = COMMANDS.find((c) => c.name === 'check')!;
  const inv = invocationOf(command, ['check', ...args], { cwd, env: { NAPEX_NO_RC: '1' } });
  process.exitCode = 0;
  await checkCommand(inv, folderRetriever(fake));
  return { stdout: logged.join('\n'), status: Number(process.exitCode) };
}
/** What is in a folder, with `/` on every system. */
const tree = (dir: string) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).map((p) => String(p).split(sep).join('/')).sort() : []);
const SVC = `public class Svc { public static void go() { Other o = new Other(); } }`;
const fixture = () => project({ 'force-app/main/default/classes/Svc.cls': SVC });

describe('napex check --fetch-missing', () => {
  it('writes into the default package directory and lists each file', async () => {
    const dir = fixture();
    const r = await check(dir, org(), '--fetch-missing');
    expect(tree(join(dir, 'force-app/main/default/classes'))).toEqual(['Other.cls', 'Other.cls-meta.xml', 'Svc.cls']);
    expect(r.stdout).toContain('wrote force-app/main/default/classes/Other.cls');
    expect(r.stdout).toContain('wrote force-app/main/default/classes/Other.cls-meta.xml');
  });

  it('writes into the folder --fetch-missing= gives', async () => {
    const dir = fixture();
    const r = await check(dir, org(), '--fetch-missing=fetched');
    expect(tree(join(dir, 'fetched'))).toContain('main/default/classes/Other.cls');
    expect(tree(join(dir, 'force-app/main/default/classes'))).toEqual(['Svc.cls']);
    expect(r.stdout).toContain('wrote fetched/main/default/classes/Other.cls');
  });

  it('never takes the word after --fetch-missing for the folder: that is a usage error naming the = form', async () => {
    const dir = fixture();
    await expect(check(dir, org(), '--fetch-missing', 'fetched')).rejects.toThrow(CliError);
    await expect(check(dir, org(), '--fetch-missing', 'fetched')).rejects.toThrow('--fetch-missing=<folder>');
    expect(existsSync(join(dir, 'fetched'))).toBe(false);
    expect(tree(join(dir, 'force-app/main/default/classes'))).toEqual(['Svc.cls']);
  });

  it('fetches what a fetched class references only with --recursive', async () => {
    const once = await check(fixture(), org(), '--fetch-missing', '--json');
    expect(JSON.parse(once.stdout).missing.map((m: { name: string }) => m.name)).toEqual(['Nope']);
    expect(once.status).toBe(3);

    logged = [];
    const dir = fixture();
    const r = await check(dir, org(), '--fetch-missing', '--recursive', '--json');
    const out = JSON.parse(r.stdout);
    expect(out.written).toContain('force-app/main/default/labels/CustomLabels.labels-meta.xml');
    expect(out.missing).toEqual([]);
    expect(r.status).toBe(0);
  });

  const LABELS = (...names: string[]) =>
    `<?xml version="1.0" encoding="UTF-8"?>\n<CustomLabels xmlns="http://soap.sforce.com/2006/04/metadata">\n` +
    names
      .map((n) => `    <labels>\n        <fullName>${n}</fullName>\n        <language>en_US</language>\n        <protected>false</protected>\n        <shortDescription>${n}</shortDescription>\n        <value>${n} value</value>\n    </labels>\n`)
      .join('') +
    `</CustomLabels>\n`;
  const labelOrg = () => project({ 'src/main/default/labels/CustomLabels.labels-meta.xml': LABELS('Sb_Hello') }) + '/src';
  const CLS = `public class Svc { public static String go() { return System.Label.Sb_Hello + System.Label.Mine; } }`;

  it('merges a fetched label into the existing labels file and keeps the existing ones', async () => {
    const dir = project({ 'force-app/main/default/classes/Svc.cls': CLS, 'force-app/main/default/labels/CustomLabels.labels-meta.xml': LABELS('Mine') });
    const r = await check(dir, labelOrg(), '--fetch-missing', '--json');
    const out = JSON.parse(r.stdout);
    expect(out.missing).toEqual([]);
    expect(out.merged).toEqual(['force-app/main/default/labels/CustomLabels.labels-meta.xml']);
    expect(readFileSync(join(dir, 'force-app/main/default/labels/CustomLabels.labels-meta.xml'), 'utf8')).toBe(LABELS('Mine', 'Sb_Hello'));
  });

  it('merges into the labels file the project already has, wherever it is', async () => {
    const dir = project({ 'force-app/main/default/classes/Svc.cls': CLS, 'force-app/main/default/labels/Mine.labels-meta.xml': LABELS('Mine') });
    const r = await check(dir, labelOrg(), '--fetch-missing', '--json');
    expect(JSON.parse(r.stdout).missing).toEqual([]);
    expect(tree(join(dir, 'force-app/main/default/labels'))).toEqual(['Mine.labels-meta.xml']);
    expect(readFileSync(join(dir, 'force-app/main/default/labels/Mine.labels-meta.xml'), 'utf8')).toBe(LABELS('Mine', 'Sb_Hello'));
  });

  it('retrieves the fields of relationship paths, record types, profiles and permission sets too', async () => {
    const meta = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
    const fake =
      project({
        'src/main/default/objects/Account/fields/Gone__c.field-meta.xml': `<CustomField ${meta}><fullName>Gone__c</fullName><label>Gone</label><type>Text</type><length>10</length></CustomField>`,
        'src/main/default/objects/Account/recordTypes/Ghost_RT.recordType-meta.xml': `<RecordType ${meta}><fullName>Ghost_RT</fullName><active>true</active><label>Ghost</label></RecordType>`,
        'src/main/default/profiles/Ghost Profile.profile-meta.xml': `<Profile ${meta}><userLicense>Salesforce</userLicense></Profile>`,
        'src/main/default/permissionsets/Ghost_PS.permissionset-meta.xml': `<PermissionSet ${meta}><label>Ghost PS</label></PermissionSet>`,
      }) + '/src';
    const dir = project({
      'force-app/main/default/classes/Svc.cls': `public class Svc { public static void go() {
        List<Contact> c = [SELECT Id, Account.Gone__c FROM Contact];
        Id rt = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName().get('Ghost_RT').getRecordTypeId();
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Ghost Profile'];
        PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Ghost_PS'];
      } }`,
    });
    const first = JSON.parse((await check(dir, fake, '--json')).stdout) as { missing: { kind: string; name: string }[] };
    expect(first.missing.map((m) => `${m.kind}:${m.name}`)).toEqual(['field:Account.Gone__c', 'permissionSet:Ghost_PS', 'profile:Ghost Profile', 'recordType:Account.Ghost_RT']);
    logged = [];
    const r = await check(dir, fake, '--fetch-missing', '--json');
    const out = JSON.parse(r.stdout) as { missing: unknown[]; written: string[] };
    expect(out.missing).toEqual([]);
    expect(out.written).toEqual(expect.arrayContaining([
      'force-app/main/default/objects/Account/fields/Gone__c.field-meta.xml',
      'force-app/main/default/objects/Account/recordTypes/Ghost_RT.recordType-meta.xml',
      'force-app/main/default/profiles/Ghost Profile.profile-meta.xml',
      'force-app/main/default/permissionsets/Ghost_PS.permissionset-meta.xml',
    ]));
    expect(r.status).toBe(0);
  });

  it('keeps an existing file and reports the retrieved one as skipped', async () => {
    const object = (label: string) => `<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>${label}</label></CustomObject>`;
    const fake =
      project({
        'src/main/default/objects/Thing__c/Thing__c.object-meta.xml': object('Org'),
        'src/main/default/objects/Thing__c/fields/Size__c.field-meta.xml': '<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Size__c</fullName><type>Number</type><precision>5</precision><scale>0</scale></CustomField>',
      }) + '/src';
    const dir = project({
      'force-app/main/default/classes/Svc.cls': `public class Svc { public static void go() { Thing__c t = new Thing__c(Size__c = 1); } }`,
      'force-app/main/default/objects/Thing__c/Thing__c.object-meta.xml': object('Mine'),
    });
    const r = await check(dir, fake, '--fetch-missing', '--json');
    const out = JSON.parse(r.stdout);
    expect(out.written).toEqual(['force-app/main/default/objects/Thing__c/fields/Size__c.field-meta.xml']);
    expect(out.skipped).toEqual(['force-app/main/default/objects/Thing__c/Thing__c.object-meta.xml']);
    expect(readFileSync(join(dir, 'force-app/main/default/objects/Thing__c/Thing__c.object-meta.xml'), 'utf8')).toContain('<label>Mine</label>');
  });
});
