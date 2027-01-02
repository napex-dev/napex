import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { folderRetriever } from '../../test/folder-retriever.ts';
import { flagsOf, projectFolder as project } from '../../test/project-folder.ts';
import { checkProject } from './index.ts';

process.env.NAPEX_CACHE_DIR = mkdtempSync(join(tmpdir(), 'napex-fetch-cache-'));

const check = (folder: string) => checkProject({ folder });
const fetch = (folder: string, org: string, more: { into?: string; recursive?: boolean } = {}) => checkProject({ folder, fetch: { retriever: folderRetriever(org), ...more } });
const org = () =>
  project({
    'src/main/default/classes/Other.cls': `public class Other { public String hi() { return System.Label.Nope; } }`,
    'src/main/default/classes/Other.cls-meta.xml': '<ApexClass xmlns="http://soap.sforce.com/2006/04/metadata"><apiVersion>68.0</apiVersion></ApexClass>',
    'src/main/default/labels/CustomLabels.labels-meta.xml': `<CustomLabels xmlns="http://soap.sforce.com/2006/04/metadata"><labels><fullName>Nope</fullName><language>en_US</language><protected>false</protected><shortDescription>x</shortDescription><value>v</value></labels></CustomLabels>`,
  }) + '/src';

const tree = (dir: string) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).map((p) => String(p).split(sep).join('/')).sort() : []);
const SVC = `public class Svc { public static void go() { Other o = new Other(); } }`;
const fixture = () => project({ 'force-app/main/default/classes/Svc.cls': SVC });

describe('napex check --fetch-missing', () => {
  it('writes into the default package directory and lists each file', async () => {
    const dir = fixture();
    const r = await fetch(dir, org());
    expect(tree(join(dir, 'force-app/main/default/classes'))).toEqual(['Other.cls', 'Other.cls-meta.xml', 'Svc.cls']);
    expect(r.written).toEqual(expect.arrayContaining(['force-app/main/default/classes/Other.cls', 'force-app/main/default/classes/Other.cls-meta.xml']));
  });

  it('writes into a default package directory written with backslashes', async () => {
    const dir = project({
      'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'plugins\\Logger', default: true }], sourceApiVersion: '68.0' }),
      'plugins/Logger/classes/Svc.cls': SVC,
    });
    const r = await fetch(dir, org());
    expect(r.written).toContain('plugins/Logger/main/default/classes/Other.cls');
    expect(tree(join(dir, 'plugins/Logger/main/default/classes'))).toContain('Other.cls');
  });

  it('writes into the folder --fetch-missing= gives', async () => {
    const dir = fixture();
    const r = await fetch(dir, org(), { into: 'fetched' });
    expect(tree(join(dir, 'fetched'))).toContain('main/default/classes/Other.cls');
    expect(tree(join(dir, 'force-app/main/default/classes'))).toEqual(['Svc.cls']);
    expect(r.written).toContain('fetched/main/default/classes/Other.cls');
  });

  it('fetches what a fetched class references only with --recursive', async () => {
    expect((await fetch(fixture(), org())).missing.map((m) => m.name)).toEqual(['Nope']);

    const out = await fetch(fixture(), org(), { recursive: true });
    expect(out.written).toContain('force-app/main/default/labels/CustomLabels.labels-meta.xml');
    expect(out.missing).toEqual([]);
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
    const out = await fetch(dir, labelOrg());
    expect(out.missing).toEqual([]);
    expect(out.merged).toEqual(['force-app/main/default/labels/CustomLabels.labels-meta.xml']);
    expect(readFileSync(join(dir, 'force-app/main/default/labels/CustomLabels.labels-meta.xml'), 'utf8')).toBe(LABELS('Mine', 'Sb_Hello'));
  });

  it('merges into the labels file the project already has, wherever it is', async () => {
    const dir = project({ 'force-app/main/default/classes/Svc.cls': CLS, 'force-app/main/default/labels/Mine.labels-meta.xml': LABELS('Mine') });
    expect((await fetch(dir, labelOrg())).missing).toEqual([]);
    expect(tree(join(dir, 'force-app/main/default/labels'))).toEqual(['Mine.labels-meta.xml']);
    expect(readFileSync(join(dir, 'force-app/main/default/labels/Mine.labels-meta.xml'), 'utf8')).toBe(LABELS('Mine', 'Sb_Hello'));
  });

  const SPLIT = (name: string, xmlns = '') =>
    `<?xml version="1.0" encoding="UTF-8"?>\n<CustomLabel${xmlns}>\n    <fullName>${name}</fullName>\n    <language>en_US</language>\n    <protected>false</protected>\n    <shortDescription>${name}</shortDescription>\n    <value>${name} value</value>\n</CustomLabel>\n`;
  const XMLNS = ' xmlns="http://soap.sforce.com/2006/04/metadata"';
  const labelsIn = 'force-app/main/default/labels';

  it('writes a fetched label to a file of its own beside the split labels of the project', async () => {
    const dir = project({ 'force-app/main/default/classes/Svc.cls': CLS, [`${labelsIn}/Mine.label-meta.xml`]: SPLIT('Mine') });
    const out = await fetch(dir, labelOrg());
    expect(out.missing).toEqual([]);
    expect(out.written).toEqual([`${labelsIn}/Sb_Hello.label-meta.xml`]);
    expect(tree(join(dir, labelsIn))).toEqual(['Mine.label-meta.xml', 'Sb_Hello.label-meta.xml']);
    expect(readFileSync(join(dir, labelsIn, 'Sb_Hello.label-meta.xml'), 'utf8')).toBe(SPLIT('Sb_Hello'));
  });

  it('leaves the CustomLabels file beside split labels alone, and the labels the project has', async () => {
    const files = { [`${labelsIn}/CustomLabels.labels-meta.xml`]: LABELS('Mine'), [`${labelsIn}/Apart.label-meta.xml`]: SPLIT('Apart') };
    const dir = project({ 'force-app/main/default/classes/Svc.cls': CLS, ...files });
    const org = project({ [`src/main/default/labels/CustomLabels.labels-meta.xml`]: LABELS('Mine', 'Apart', 'Sb_Hello') }) + '/src';
    const out = await fetch(dir, org);
    expect(out.missing).toEqual([]);
    expect([out.written, out.merged]).toEqual([[`${labelsIn}/Sb_Hello.label-meta.xml`], []]);
    for (const [path, text] of Object.entries(files)) expect(readFileSync(join(dir, path), 'utf8')).toBe(text);
  });

  it('keeps to the CustomLabels folder when the project splits its labels there', async () => {
    const empty = `<?xml version="1.0" encoding="UTF-8"?>\n<CustomLabels${XMLNS}></CustomLabels>\n`;
    const dir = project({
      'force-app/main/default/classes/Svc.cls': CLS,
      [`${labelsIn}/CustomLabels/CustomLabels.labels-meta.xml`]: empty,
      [`${labelsIn}/CustomLabels/Mine.label-meta.xml`]: SPLIT('Mine', XMLNS),
    });
    const out = await fetch(dir, labelOrg());
    expect(out.missing).toEqual([]);
    expect(out.written).toEqual([`${labelsIn}/CustomLabels/Sb_Hello.label-meta.xml`]);
    expect(readFileSync(join(dir, labelsIn, 'CustomLabels/Sb_Hello.label-meta.xml'), 'utf8')).toBe(SPLIT('Sb_Hello', XMLNS));
    expect(readFileSync(join(dir, labelsIn, 'CustomLabels/CustomLabels.labels-meta.xml'), 'utf8')).toBe(empty);
  });

  it.each([
    ['one split label', { 'lib/labels/Theirs.label-meta.xml': SPLIT('Theirs') }],
    ['a CustomLabels file', { 'lib/labels/CustomLabels.labels-meta.xml': LABELS('Theirs') }],
  ])('writes no label into a library that holds %s', async (_, library) => {
    const own = `${labelsIn}/CustomLabels.labels-meta.xml`;
    for (const held of [{}, { [own]: LABELS('Mine') }] as Record<string, string>[]) {
      const dir = project({ 'force-app/main/default/classes/Svc.cls': CLS.replace(' + System.Label.Mine', ''), ...library, ...held });
      const before = tree(join(dir, 'lib'));
      const out = await checkProject({ folder: dir, flags: flagsOf(dir, '--source', 'lib=lib'), fetch: { retriever: folderRetriever(labelOrg()) } });
      expect(out.missing).toEqual([]);
      expect([...out.written!, ...out.merged!]).toEqual([own]);
      expect(tree(join(dir, 'lib'))).toEqual(before);
      for (const [path, text] of Object.entries(library)) expect(readFileSync(join(dir, path), 'utf8')).toBe(text);
    }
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
    const first = await check(dir);
    expect(first.missing.map((m) => `${m.kind}:${m.name}`)).toEqual(['field:Account.Gone__c', 'permissionSet:Ghost_PS', 'profile:Ghost Profile', 'recordType:Account.Ghost_RT']);
    const out = await fetch(dir, fake);
    expect(out.missing).toEqual([]);
    expect(out.written).toEqual(expect.arrayContaining([
      'force-app/main/default/objects/Account/fields/Gone__c.field-meta.xml',
      'force-app/main/default/objects/Account/recordTypes/Ghost_RT.recordType-meta.xml',
      'force-app/main/default/profiles/Ghost Profile.profile-meta.xml',
      'force-app/main/default/permissionsets/Ghost_PS.permissionset-meta.xml',
    ]));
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
    const out = await fetch(dir, fake);
    expect(out.written).toEqual(['force-app/main/default/objects/Thing__c/fields/Size__c.field-meta.xml']);
    expect(out.skipped).toEqual(['force-app/main/default/objects/Thing__c/Thing__c.object-meta.xml']);
    expect(readFileSync(join(dir, 'force-app/main/default/objects/Thing__c/Thing__c.object-meta.xml'), 'utf8')).toContain('<label>Mine</label>');
  });
});
