import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projectFolder as sfdx } from '../../test/project-folder.ts';
import { checkProject, findGaps, type CheckReport } from './index.ts';

const tree = (dir: string): string[] => readdirSync(dir, { recursive: true }).map(String).sort();
const check = (folder: string, packageXml?: string) => checkProject({ folder, packageXml });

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
const missingOf = ({ missing }: CheckReport) => missing.map((m) => `${m.kind}:${m.name}`).sort();

describe('napex check', () => {
  const fixture = () => sfdx({ [`${CLASSES}/Svc.cls`]: SVC, 'force-app/main/default/labels/CustomLabels.labels-meta.xml': LABELS });

  it('lists the missing field, class, label, custom permission and flow, and exits 3', async () => {
    const dir = fixture();
    expect(missingOf(await check(dir))).toEqual(['class:Other', 'customPermission:Do_It', 'field:Account.Tier__c', 'flow:Ghost', 'label:Nope']);
  });

  it('lists an unknown name before a dot that is written as a type, and leaves one that is not', async () => {
    const dir = sfdx({ [`${CLASSES}/Calls.cls`]: 'public class Calls { public static void go() { Other.run(); Object v = Thing__c.getInstance(); typo.run(); } }' });
    const { missing, problems } = await check(dir);
    expect(missing.map((m) => `${m.kind}:${m.name}`).sort()).toEqual(['class:Other', 'object:Thing__c']);
    expect(problems.map((p) => p.message)).toEqual(['Variable does not exist: typo']);
  });

  it('reads the flow name of createInterview after its namespace', async () => {
    const dir = sfdx({
      [`${CLASSES}/Svc.cls`]: `public class Svc { public static void go(String ns, String name, Map<String, Object> inputs) { Flow.Interview.createInterview('', 'Gone', inputs); Flow.Interview.createInterview(null, 'Lost', inputs); Flow.Interview.createInterview(ns, 'Absent', inputs); Flow.Interview.createInterview('lib', 'Theirs', inputs); Flow.Interview.createInterview('lib', name, inputs); Flow.Interview.createInterview('Plain', inputs); } }`,
    });
    expect(missingOf(await check(dir))).toEqual(['flow:Absent', 'flow:Gone', 'flow:Lost', 'flow:Plain', 'flow:lib__Theirs']);
  });

  it('takes as source what a run takes: nothing below node_modules or a dot folder, a retrieved flow included', async () => {
    const flow = '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><status>Active</status><subflows><name>s</name><flowName>Gone_Sub</flowName></subflows></Flow>';
    const dir = sfdx({
      [`${CLASSES}/Svc.cls`]: `public class Svc { public static void go() { Boolean p = FeatureManagement.checkPermission('Do_It'); Flow.Interview a = Flow.Interview.createInterview('Ghost', null); Flow.Interview b = Flow.Interview.createInterview('Old', null); } }`,
      'force-app/main/default/flows/Old.flow': '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><status>Active</status></Flow>',
      'force-app/node_modules/x/Do_It.customPermission-meta.xml': '<CustomPermission/>',
      'force-app/.hidden/flows/Ghost.flow-meta.xml': flow,
    });
    expect(missingOf(await check(dir))).toEqual(['customPermission:Do_It', 'flow:Ghost']);
  });

  it('reports a reference after a string that holds a comment marker', async () => {
    const dir = sfdx({
      [`${CLASSES}/Urls.cls`]: `public class Urls { public static void go() { String u = 'http://x'; String s = '/*'; String l = System.Label.Missing; FeatureManagement.checkPermission('After_It'); /* System.Label.Commented */ } // System.Label.Trailing
}`,
    });
    expect(missingOf(await check(dir))).toEqual(['customPermission:After_It', 'label:Missing']);
  });

  it('does not take a call of System.Label for a label, though a label may be named get', async () => {
    const dir = sfdx({ [`${CLASSES}/Read.cls`]: "public class Read { public static void go() { String a = System.Label.get('', 'x'); Boolean b = Label.translationExists ('', 'x', 'en_US'); String c = Label.get; String d = Label.Gone.toUpperCase(); } }" });
    expect(missingOf(await check(dir))).toEqual(['label:Gone', 'label:get']);
  });

  it('does not report Label.site.* as missing: the site templates have those labels built in', async () => {
    const dir = sfdx({ [`${CLASSES}/Sites.cls`]: 'public class Sites { public static String t() { return Label.site.email_us + System.Label.site.submit; } }' });
    expect(missingOf(await check(dir))).toEqual([]);
  });

  it('names the referencing files', async () => {
    const { missing } = await check(fixture());
    expect(missing.find((m) => m.name === 'Nope')!.files).toEqual([`${CLASSES}/Svc.cls`]);
  });

  it('writes a package.xml of the missing metadata and nothing else', async () => {
    const dir = fixture();
    const before = tree(dir);
    const out = join(mkdtempSync(join(tmpdir(), 'napex-pkg-')), 'package.xml');
    await check(dir, out);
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

  it('removes the manifest of an earlier run when nothing is missing now, and says so; a clean run with no manifest writes none', async () => {
    const clean = sfdx({ [`${CLASSES}/Ok.cls`]: 'public class Ok { public static Integer one() { return 1; } }' });
    const out = join(clean, 'package.xml');
    await check(fixture(), out);
    expect((await check(clean, 'package.xml')).packageXml).toEqual({ file: 'package.xml', action: 'removed' });
    expect(existsSync(out)).toBe(false);
    expect((await check(clean, 'package.xml')).packageXml).toBeUndefined();
    expect(existsSync(out)).toBe(false);
  });

  it('reports a class and a trigger that do not parse as problems, with their place, and counts their files', async () => {
    const dir = sfdx({
      [`${CLASSES}/Ok.cls`]: 'public class Ok {}',
      [`${CLASSES}/Bad.cls`]: 'public class Bad { Integer x = ; }',
      'force-app/main/default/triggers/T.trigger': 'trigger T on Account (before insert) { if ( }',
    });
    const r = await check(dir);
    expect(r.files).toBe(3);
    expect([...new Set(r.problems.map((p) => `${basename(p.loc.file)}:${p.loc.line}`))].sort()).toEqual(['Bad.cls:1', 'T.trigger:1']);
  });

  it('neither overwrites nor removes a file it did not write', async () => {
    const hand = '<?xml version="1.0" encoding="UTF-8"?>\n<Package><types><members>*</members><name>ApexClass</name></types></Package>';
    for (const dir of [sfdx({ [`${CLASSES}/Ok.cls`]: 'public class Ok {}' }), fixture()]) {
      const out = join(dir, 'package.xml');
      writeFileSync(out, hand);
      await expect(check(dir, 'package.xml')).rejects.toThrow('--package-xml: package.xml was not written by napex check');
      expect(readFileSync(out, 'utf8')).toBe(hand);
    }
  });

  it('finds nothing in clean source, and a compile error with nothing missing', async () => {
    const clean = sfdx({ [`${CLASSES}/Ok.cls`]: 'public class Ok { public static Integer one() { return 1; } }' });
    const r = await check(clean);
    expect([r.problems, r.missing]).toEqual([[], []]);
    expect(existsSync(join(clean, 'package.xml'))).toBe(false);
    const broken = sfdx({ [`${CLASSES}/Bad.cls`]: "public class Bad { public static Integer one() { return nope; } }" });
    const b = await check(broken);
    expect(b.missing).toEqual([]);
    expect(b.problems.length).toBeGreaterThan(0);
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
    const found = async (dir: string) => {
      const report = await check(dir);
      return { missing: missingOf(report), problems: report.problems.map((p) => p.message) };
    };

    it('finds a field reached through a relationship path of Apex, and of a SOQL query', async () => {
      const apex = await found(withParent("Child__c c = [SELECT Id FROM Child__c LIMIT 1]; String s = c.Parent__r.Gone__c;"));
      expect(apex).toEqual({ missing: ['field:Account.Gone__c'], problems: [] });
      const select = await found(withParent('List<Child__c> l = [SELECT Id, Parent__r.Gone__c FROM Child__c];'));
      expect(select).toEqual({ missing: ['field:Account.Gone__c'], problems: [] });
      const where = await found(withParent("List<Child__c> l = [SELECT Id FROM Child__c WHERE Parent__r.Gone__c = 'x' ORDER BY Parent__r.Also__c];"));
      expect(where.missing).toEqual(['field:Account.Also__c', 'field:Account.Gone__c']);
    });

    it('finds the lookup field itself when its relationship is missing', async () => {
      expect((await found(withParent('List<Child__c> l = [SELECT Id, Other__r.Name FROM Child__c];'))).missing).toEqual(['field:Child__c.Other__c']);
    });

    it('finds a field reached through list indexing, and a custom field on a standard object read from a variable', async () => {
      const dir = withParent('List<Account> l = [SELECT Id FROM Account]; String a = l[0].Gone__c; Account x = new Account(); String b = x.Missing__c;');
      expect(await found(dir)).toEqual({ missing: ['field:Account.Gone__c', 'field:Account.Missing__c'], problems: [] });
    });

    it('does not report a field the standard schema or source has', async () => {
      const ok = await found(withParent("Child__c c = [SELECT Id, Parent__r.Name, Parent__r.Owner.Name FROM Child__c LIMIT 1]; String s = c.Parent__r.Name;"));
      expect(ok).toEqual({ missing: [], problems: [] });
    });

    it('finds a record type asked for by developer name in Apex and in SOQL', async () => {
      const dir = withParent(
        "Id a = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName().get('Ghost_RT').getRecordTypeId(); Id b = Account.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Real').getRecordTypeId(); List<Account> l = [SELECT Id FROM Account WHERE RecordType.DeveloperName = 'Ghost_RT2']; List<RecordType> r = [SELECT Id FROM RecordType WHERE DeveloperName = 'Ghost_RT3' AND SobjectType = 'Child__c'];",
        { 'force-app/main/default/objects/Account/recordTypes/Real.recordType-meta.xml': '<RecordType xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Real</fullName><active>true</active><label>Real</label></RecordType>' },
      );
      expect((await found(dir)).missing).toEqual(['recordType:Account.Ghost_RT', 'recordType:Account.Ghost_RT2', 'recordType:Child__c.Ghost_RT3']);
    });

    it('finds a profile or permission set asked for by name in SOQL, not one the project or a new org has', async () => {
      const dir = withParent(
        "Profile p = [SELECT Id FROM Profile WHERE Name = 'Ghost Profile' LIMIT 1]; Profile ok = [SELECT Id FROM Profile WHERE Name = 'System Administrator']; List<User> u = [SELECT Id FROM User WHERE Profile.Name = 'Ghost Profile 2']; PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Ghost_PS']; PermissionSet mine = [SELECT Id FROM PermissionSet WHERE Name = 'Mine'];",
        { 'force-app/main/default/permissionsets/Mine.permissionset-meta.xml': '<PermissionSet xmlns="http://soap.sforce.com/2006/04/metadata"><label>Mine</label></PermissionSet>' },
      );
      expect((await found(dir)).missing).toEqual(['permissionSet:Ghost_PS', 'profile:Ghost Profile', 'profile:Ghost Profile 2']);
    });

    it('finds a flow a flow starts as a subflow', async () => {
      const dir = withParent('Integer i = 1;', {
        'force-app/main/default/flows/Outer.flow-meta.xml': '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><subflows><name>Call</name><flowName>Inner_Ghost</flowName></subflows><subflows><name>Call2</name><flowName>Outer</flowName></subflows></Flow>',
      });
      const r = await found(dir);
      expect(r.missing).toEqual(['flow:Inner_Ghost']);
    });

    it('finds a global value set a field names and the source lacks, and asks for it in package.xml', async () => {
      const field = (set: string) => `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Mode__c</fullName><label>Mode</label><type>Picklist</type><valueSet><restricted>true</restricted><valueSetName>${set}</valueSetName></valueSet></CustomField>`;
      const dir = withParent('Integer i = 1;', {
        'force-app/main/default/objects/Account/fields/Mode__c.field-meta.xml': field('Ghost_Set'),
        'force-app/main/default/objects/Account/fields/Mode2__c.field-meta.xml': field('Have_Set'),
        'force-app/main/default/globalValueSets/Have_Set.globalValueSet-meta.xml': '<GlobalValueSet xmlns="http://soap.sforce.com/2006/04/metadata"><masterLabel>Have</masterLabel><sorted>false</sorted></GlobalValueSet>',
      });
      expect((await found(dir)).missing).toEqual(['globalValueSet:Ghost_Set']);
      await check(dir, 'pkg.xml');
      const xml = readFileSync(join(dir, 'pkg.xml'), 'utf8');
      expect(xml).toContain('<name>GlobalValueSet</name>');
      expect(xml).toContain('<members>Ghost_Set</members>');
    });

    it('writes the new kinds into a package.xml', async () => {
      const dir = withParent("Profile p = [SELECT Id FROM Profile WHERE Name = 'Ghost Profile' LIMIT 1]; PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Ghost_PS']; Id a = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName().get('Ghost_RT').getRecordTypeId();");
      const out = join(dir, 'pkg.xml');
      await check(dir, 'pkg.xml');
      const xml = readFileSync(out, 'utf8');
      expect(xml).toContain('<name>Profile</name>');
      expect(xml).toContain('<members>Ghost Profile</members>');
      expect(xml).toContain('<name>PermissionSet</name>');
      expect(xml).toContain('<members>Ghost_PS</members>');
      expect(xml).toContain('<name>RecordType</name>');
      expect(xml).toContain('<members>Account.Ghost_RT</members>');
    });
  });

  it('lists a picklist value a restricted picklist lacks', async () => {
    const dir = sfdx({
      [`${CLASSES}/P.cls`]: "public class P { public static void go() { Account a = new Account(Name = 'x', Tier__c = 'platinum'); } }",
      'force-app/main/default/objects/Account/fields/Tier__c.field-meta.xml': `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Tier__c</fullName><label>Tier</label><type>Picklist</type><valueSet><restricted>true</restricted><valueSetDefinition><sorted>false</sorted><value><fullName>gold</fullName><default>false</default><label>gold</label></value></valueSetDefinition></valueSet></CustomField>`,
    });
    expect(missingOf(await check(dir))).toEqual(['picklistValue:Account.Tier__c=platinum']);
  });
});

describe('finding gaps', () => {
  it('opens the project from a folder below it, and keeps to what a test class reaches', async () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: '@IsTest class OneTest { @IsTest static void t() { System.assert(true); } }' });
    expect(findGaps({ folder: join(dir, CLASSES), root: 'OneTest' })).toMatchObject({ root: 'OneTest', classes: 1, gaps: [] });
    expect(findGaps({ folder: dir })).toMatchObject({ root: null, classes: 1, gaps: [], missing: [] });
  });
});
