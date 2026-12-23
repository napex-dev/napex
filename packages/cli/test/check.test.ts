import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-check-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}
const napex = (cwd: string, ...args: string[]) => spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, ...args], { cwd, encoding: 'utf8' });
const tree = (dir: string): string[] => readdirSync(dir, { recursive: true }).map(String).sort();

const CLASSES = 'force-app/main/default/classes';
const LABELS = `<CustomLabels xmlns="http://soap.sforce.com/2006/04/metadata"><labels><fullName>Have</fullName><language>en_US</language><protected>false</protected><shortDescription>x</shortDescription><value>v</value></labels></CustomLabels>`;
const SVC = `public class Svc {
  public static void go() {
    Account a = new Account(Name = 'x', Tier__c = 'gold');
    String have = System.Label.Have;
    String nope = System.Label.Nope;
    Other o = new Other();
    Boolean p = FeatureManagement.checkPermission('Do_It');
    Flow.Interview f = Flow.Interview.createInterview('Ghost', new Map<String, Object>());
  }
}`;
type Item = { kind: string; name: string; files: string[] };
const missingOf = (stdout: string) => (JSON.parse(stdout).missing as Item[]).map((m) => `${m.kind}:${m.name}`).sort();

describe('napex check', () => {
  const fixture = () => sfdx({ [`${CLASSES}/Svc.cls`]: SVC, 'force-app/main/default/labels/CustomLabels.labels-meta.xml': LABELS });

  it('lists the missing field, class, label, custom permission and flow, and exits 3', () => {
    const dir = fixture();
    const r = napex(dir, 'check', '--json');
    expect(r.stderr).toBe('');
    expect(missingOf(r.stdout)).toEqual(['class:Other', 'customPermission:Do_It', 'field:Account.Tier__c', 'flow:Ghost', 'label:Nope']);
    expect(r.status).toBe(3);
  });

  // The files a test run reads are the files check reads: one source tree per folder (docs/adr/0044).
  it('takes as source what a run takes: nothing below node_modules or a dot folder, a retrieved flow included', () => {
    const flow = '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><status>Active</status><subflows><name>s</name><flowName>Gone_Sub</flowName></subflows></Flow>';
    const dir = sfdx({
      [`${CLASSES}/Svc.cls`]: `public class Svc { public static void go() { Boolean p = FeatureManagement.checkPermission('Do_It'); Flow.Interview a = Flow.Interview.createInterview('Ghost', null); Flow.Interview b = Flow.Interview.createInterview('Old', null); } }`,
      'force-app/main/default/flows/Old.flow': '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><status>Active</status></Flow>',
      'force-app/node_modules/x/Do_It.customPermission-meta.xml': '<CustomPermission/>',
      'force-app/.hidden/flows/Ghost.flow-meta.xml': flow,
    });
    expect(missingOf(napex(dir, 'check', '--json').stdout)).toEqual(['customPermission:Do_It', 'flow:Ghost']);
  });

  it('does not report Label.site.* as missing: the site templates have those labels built in', () => {
    const dir = sfdx({ [`${CLASSES}/Sites.cls`]: 'public class Sites { public static String t() { return Label.site.email_us + System.Label.site.submit; } }' });
    const r = napex(dir, 'check', '--json');
    expect(missingOf(r.stdout)).toEqual([]);
  });

  it('names the referencing files with --references', () => {
    const dir = fixture();
    const json = JSON.parse(napex(dir, 'check', '--json').stdout).missing as Item[];
    expect(json.find((m) => m.name === 'Nope')!.files).toEqual([`${CLASSES}/Svc.cls`]);
    const text = napex(dir, 'check', '--references').stdout;
    expect(text).toContain('Account.Tier__c');
    expect(text).toContain(`${CLASSES}/Svc.cls`);
  });

  it('writes a package.xml of the missing metadata and nothing else', () => {
    const dir = fixture();
    const before = tree(dir);
    const out = join(mkdtempSync(join(tmpdir(), 'napex-pkg-')), 'package.xml');
    expect(napex(dir, 'check', '--package-xml', out).status).toBe(3);
    const xml = readFileSync(out, 'utf8');
    expect(xml).toContain('<name>ApexClass</name>');
    expect(xml).toContain('<members>Other</members>');
    expect(xml).toContain('<name>CustomField</name>');
    expect(xml).toContain('<members>Account.Tier__c</members>');
    expect(xml).toContain('<name>Flow</name>');
    expect(xml).toContain('<name>CustomLabel</name>');
    expect(xml).toContain('<name>CustomPermission</name>');
    expect(xml).toContain('<version>68.0</version>');
    expect(tree(dir)).toEqual(before);
  });

  it('removes the manifest of an earlier run when nothing is missing now, and says so; a clean run with no manifest writes none', () => {
    const clean = sfdx({ [`${CLASSES}/Ok.cls`]: 'public class Ok { public static Integer one() { return 1; } }' });
    const out = join(clean, 'package.xml');
    writeFileSync(out, '<Package><types><members>Stale</members></types></Package>');
    const r = napex(clean, 'check', '--package-xml', 'package.xml', '--json');
    expect(r.status).toBe(0);
    expect(existsSync(out)).toBe(false);
    expect(JSON.parse(r.stdout).packageXml).toEqual({ file: 'package.xml', action: 'removed' });
    expect(napex(clean, 'check', '--package-xml', 'package.xml').stdout).not.toContain('removed');
    expect(existsSync(out)).toBe(false);
  });

  it('exits 0 on clean source and 1 on a compile error with nothing missing', () => {
    const clean = sfdx({ [`${CLASSES}/Ok.cls`]: 'public class Ok { public static Integer one() { return 1; } }' });
    const r = napex(clean, 'check');
    expect(r.status).toBe(0);
    expect(existsSync(join(clean, 'package.xml'))).toBe(false);
    const broken = sfdx({ [`${CLASSES}/Bad.cls`]: "public class Bad { public static Integer one() { return nope; } }" });
    const b = napex(broken, 'check', '--json');
    expect(JSON.parse(b.stdout).missing).toEqual([]);
    expect(JSON.parse(b.stdout).problems.length).toBeGreaterThan(0);
    expect(b.status).toBe(1);
  });

  describe('references the checker does not report as errors, or reports without the object', () => {
    const PARENT = `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Parent__c</fullName><label>P</label><type>Lookup</type><referenceTo>Account</referenceTo><relationshipName>Parent</relationshipName></CustomField>`;
    const withParent = (body: string, extra: Record<string, string> = {}) =>
      sfdx({
        [`${CLASSES}/Svc.cls`]: `public class Svc { public static void go() { ${body} } }`,
        'force-app/main/default/objects/Child__c/Child__c.object-meta.xml': '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Child</label></CustomObject>',
        'force-app/main/default/objects/Child__c/fields/Parent__c.field-meta.xml': PARENT,
        ...extra,
      });
    const check = (dir: string) => {
      const r = napex(dir, 'check', '--json');
      const out = JSON.parse(r.stdout) as { missing: Item[]; problems: { message: string }[] };
      return { missing: out.missing.map((m) => `${m.kind}:${m.name}`).sort(), problems: out.problems.map((p) => p.message), status: r.status };
    };

    it('finds a field reached through a relationship path of Apex, and of a SOQL query', () => {
      const apex = check(withParent("Child__c c = [SELECT Id FROM Child__c LIMIT 1]; String s = c.Parent__r.Gone__c;"));
      expect(apex).toEqual({ missing: ['field:Account.Gone__c'], problems: [], status: 3 });
      const select = check(withParent('List<Child__c> l = [SELECT Id, Parent__r.Gone__c FROM Child__c];'));
      expect(select).toEqual({ missing: ['field:Account.Gone__c'], problems: [], status: 3 });
      const where = check(withParent("List<Child__c> l = [SELECT Id FROM Child__c WHERE Parent__r.Gone__c = 'x' ORDER BY Parent__r.Also__c];"));
      expect(where.missing).toEqual(['field:Account.Also__c', 'field:Account.Gone__c']);
    });

    it('finds the lookup field itself when its relationship is missing', () => {
      expect(check(withParent('List<Child__c> l = [SELECT Id, Other__r.Name FROM Child__c];')).missing).toEqual(['field:Child__c.Other__c']);
    });

    it('finds a field reached through list indexing, and a custom field on a standard object read from a variable', () => {
      const dir = withParent('List<Account> l = [SELECT Id FROM Account]; String a = l[0].Gone__c; Account x = new Account(); String b = x.Missing__c;');
      expect(check(dir)).toEqual({ missing: ['field:Account.Gone__c', 'field:Account.Missing__c'], problems: [], status: 3 });
    });

    it('does not report a field the standard schema or source has', () => {
      const ok = check(withParent("Child__c c = [SELECT Id, Parent__r.Name, Parent__r.Owner.Name FROM Child__c LIMIT 1]; String s = c.Parent__r.Name;"));
      expect(ok).toEqual({ missing: [], problems: [], status: 0 });
    });

    it('finds a record type asked for by developer name in Apex and in SOQL', () => {
      const dir = withParent(
        "Id a = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName().get('Ghost_RT').getRecordTypeId(); Id b = Account.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Real').getRecordTypeId(); List<Account> l = [SELECT Id FROM Account WHERE RecordType.DeveloperName = 'Ghost_RT2']; List<RecordType> r = [SELECT Id FROM RecordType WHERE DeveloperName = 'Ghost_RT3' AND SobjectType = 'Child__c'];",
        { 'force-app/main/default/objects/Account/recordTypes/Real.recordType-meta.xml': '<RecordType xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Real</fullName><active>true</active><label>Real</label></RecordType>' },
      );
      expect(check(dir).missing).toEqual(['recordType:Account.Ghost_RT', 'recordType:Account.Ghost_RT2', 'recordType:Child__c.Ghost_RT3']);
    });

    it('finds a profile or permission set asked for by name in SOQL, not one the project or a new org has', () => {
      const dir = withParent(
        "Profile p = [SELECT Id FROM Profile WHERE Name = 'Ghost Profile' LIMIT 1]; Profile ok = [SELECT Id FROM Profile WHERE Name = 'System Administrator']; List<User> u = [SELECT Id FROM User WHERE Profile.Name = 'Ghost Profile 2']; PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Ghost_PS']; PermissionSet mine = [SELECT Id FROM PermissionSet WHERE Name = 'Mine'];",
        { 'force-app/main/default/permissionsets/Mine.permissionset-meta.xml': '<PermissionSet xmlns="http://soap.sforce.com/2006/04/metadata"><label>Mine</label></PermissionSet>' },
      );
      expect(check(dir).missing).toEqual(['permissionSet:Ghost_PS', 'profile:Ghost Profile', 'profile:Ghost Profile 2']);
    });

    it('finds a flow a flow starts as a subflow', () => {
      const dir = withParent('Integer i = 1;', {
        'force-app/main/default/flows/Outer.flow-meta.xml': '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><subflows><name>Call</name><flowName>Inner_Ghost</flowName></subflows><subflows><name>Call2</name><flowName>Outer</flowName></subflows></Flow>',
      });
      const r = check(dir);
      expect(r.missing).toEqual(['flow:Inner_Ghost']);
    });

    it('finds a global value set a field names and the source lacks, and asks for it in package.xml', () => {
      const field = (set: string) => `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Mode__c</fullName><label>Mode</label><type>Picklist</type><valueSet><restricted>true</restricted><valueSetName>${set}</valueSetName></valueSet></CustomField>`;
      const dir = withParent('Integer i = 1;', {
        'force-app/main/default/objects/Account/fields/Mode__c.field-meta.xml': field('Ghost_Set'),
        'force-app/main/default/objects/Account/fields/Mode2__c.field-meta.xml': field('Have_Set'),
        'force-app/main/default/globalValueSets/Have_Set.globalValueSet-meta.xml': '<GlobalValueSet xmlns="http://soap.sforce.com/2006/04/metadata"><masterLabel>Have</masterLabel><sorted>false</sorted></GlobalValueSet>',
      });
      expect(check(dir).missing).toEqual(['globalValueSet:Ghost_Set']);
      napex(dir, 'check', '--package-xml', 'pkg.xml');
      const xml = readFileSync(join(dir, 'pkg.xml'), 'utf8');
      expect(xml).toContain('<name>GlobalValueSet</name>');
      expect(xml).toContain('<members>Ghost_Set</members>');
    });

    it('writes the new kinds into a package.xml', () => {
      const dir = withParent("Profile p = [SELECT Id FROM Profile WHERE Name = 'Ghost Profile' LIMIT 1]; PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Ghost_PS']; Id a = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName().get('Ghost_RT').getRecordTypeId();");
      const out = join(dir, 'pkg.xml');
      napex(dir, 'check', '--package-xml', 'pkg.xml');
      const xml = readFileSync(out, 'utf8');
      expect(xml).toContain('<name>Profile</name>');
      expect(xml).toContain('<members>Ghost Profile</members>');
      expect(xml).toContain('<name>PermissionSet</name>');
      expect(xml).toContain('<members>Ghost_PS</members>');
      expect(xml).toContain('<name>RecordType</name>');
      expect(xml).toContain('<members>Account.Ghost_RT</members>');
    });
  });

  it('lists a picklist value a restricted picklist lacks', () => {
    const dir = sfdx({
      [`${CLASSES}/P.cls`]: "public class P { public static void go() { Account a = new Account(Name = 'x', Tier__c = 'platinum'); } }",
      'force-app/main/default/objects/Account/fields/Tier__c.field-meta.xml': `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Tier__c</fullName><label>Tier</label><type>Picklist</type><valueSet><restricted>true</restricted><valueSetDefinition><sorted>false</sorted><value><fullName>gold</fullName><default>false</default><label>gold</label></value></valueSetDefinition></valueSet></CustomField>`,
    });
    const r = napex(dir, 'check', '--json');
    expect(missingOf(r.stdout)).toEqual(['picklistValue:Account.Tier__c=platinum']);
    expect(r.status).toBe(3);
  });
});
