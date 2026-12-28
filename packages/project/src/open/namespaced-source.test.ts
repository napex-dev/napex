import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openSession } from '../testing/session.ts';

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const dir = mkdtempSync(join(tmpdir(), 'napex-ns-source-'));
const put = (path: string, body: string) => {
  mkdirSync(join(dir, path, '..'), { recursive: true });
  writeFileSync(join(dir, path), body);
};
const object = (extra = '') => `<CustomObject ${NS}><label>Thing</label><pluralLabel>Things</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus>${extra}</CustomObject>`;
const field = (name: string, type = 'Text', extra = '') => `<CustomField ${NS}><fullName>${name}</fullName><label>${name}</label><type>${type}</type>${type === 'Text' ? '<length>20</length>' : ''}${extra}</CustomField>`;
const lookup = (name: string, to: string, rel: string) => field(name, 'Lookup', `<referenceTo>${to}</referenceTo><relationshipName>${rel}</relationshipName><deleteConstraint>SetNull</deleteConstraint>`);
const test = (cls: string, ...bodies: string[]) => `@IsTest private class ${cls} {\n${bodies.map((b, i) => `  @IsTest static void m${i}() { ${b} }`).join('\n')}\n}`;

put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], namespace: 'own', sourceApiVersion: '58.0' }));

const PKG = 'pkg/src/main/default';
put(`${PKG}/objects/Thing__c/Thing__c.object-meta.xml`, object());
put(`${PKG}/objects/Thing__c/fields/Val__c.field-meta.xml`, field('Val__c'));
put(`${PKG}/objects/Part__c/Part__c.object-meta.xml`, object());
put(`${PKG}/objects/Part__c/fields/Thing__c.field-meta.xml`, lookup('Thing__c', 'Thing__c', 'Parts'));
put(`${PKG}/objects/Conf__c/Conf__c.object-meta.xml`, `<CustomObject ${NS}><label>Conf</label><customSettingsType>Hierarchy</customSettingsType></CustomObject>`);
put(`${PKG}/objects/Conf__c/fields/Flag__c.field-meta.xml`, field('Flag__c', 'Checkbox', '<defaultValue>true</defaultValue>'));
put(`${PKG}/objects/Rule__mdt/Rule__mdt.object-meta.xml`, `<CustomObject ${NS}><label>Rule</label><pluralLabel>Rules</pluralLabel></CustomObject>`);
put(`${PKG}/objects/Rule__mdt/fields/Kind__c.field-meta.xml`, field('Kind__c'));
put(`${PKG}/customMetadata/Rule.Main.md-meta.xml`, `<CustomMetadata ${NS}><label>Main</label><values><field>Kind__c</field><value xsi:type="xsd:string" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">main</value></values></CustomMetadata>`);
put(`${PKG}/labels/CustomLabels.labels-meta.xml`, `<CustomLabels ${NS}><labels><fullName>Greeting</fullName><value>hello</value></labels></CustomLabels>`);
put(
  `${PKG}/classes/Shared.cls`,
  `public class Shared { public static String who() { return 'lib'; } }`,
);
put(
  `${PKG}/classes/Helper.cls`,
  `public class Helper {
  public static String bare() {
    insert new Thing__c(Name = 'a', Val__c = 'bare');
    Thing__c t = [SELECT Id, Val__c FROM Thing__c WHERE Val__c = 'bare'];
    insert new Part__c(Thing__c = t.Id);
    return t.Val__c + ':' + Thing__c.SObjectType.getDescribe().getName() + ':' + Schema.SObjectType.Thing__c.fields.Val__c.getName();
  }
  public static String prefixed() {
    lib__Thing__c t = new lib__Thing__c(Name = 'b', lib__Val__c = 'prefixed');
    insert t;
    return [SELECT lib__Val__c FROM lib__Thing__c WHERE lib__Val__c = 'prefixed'].lib__Val__c;
  }
  public static String parts() {
    Thing__c t = [SELECT Id, (SELECT Id FROM Parts__r) FROM Thing__c LIMIT 1];
    return String.valueOf(t.Parts__r.size());
  }
  public static String settings() {
    insert new Conf__c(SetupOwnerId = UserInfo.getOrganizationId(), Flag__c = true);
    return String.valueOf(Conf__c.getOrgDefaults().Flag__c) + ':' + Rule__mdt.getInstance('Main').Kind__c + ':' + Label.Greeting + ':' + Label.lib.Greeting;
  }
  public static String localNames() { return Schema.SObjectType.Thing__c.getLocalName(); }
  public static String fieldLocalName() { return Schema.SObjectType.Thing__c.fields.Val__c.getLocalName(); }
  public static String shared() { return Shared.who() + ':' + lib.Shared.who(); }
  public static String dynamicNames() {
    SObject s = (SObject) Type.forName('Thing__c').newInstance();
    return String.valueOf(s.getSObjectType()) + ':' + String.valueOf(Schema.getGlobalDescribe().containsKey('lib__thing__c'));
  }
}`,
);

put('force-app/classes/Shared.cls', `public class Shared { public static String who() { return 'project'; } }`);
put(
  'force-app/classes/OutsideTest.cls',
  test(
    'OutsideTest',
    `System.assertEquals('bare:lib__Thing__c:lib__Val__c', lib.Helper.bare());`,
    `System.assertEquals('prefixed', lib.Helper.prefixed());`,
    `lib.Helper.bare(); System.assertEquals('1', lib.Helper.parts());`,
    `System.assertEquals('true:main:hello:hello', lib.Helper.settings());`,
    `System.assertEquals('lib:lib', lib.Helper.shared()); System.assertEquals('project', Shared.who()); System.assertEquals('lib', lib.Shared.who());`,
    `System.assertEquals('lib__Thing__c:true', lib.Helper.dynamicNames());`,
    `lib__Thing__c t = new lib__Thing__c(Name = 'x', lib__Val__c = 'v'); insert t;
     lib__Part__c p = new lib__Part__c(lib__Thing__c = t.Id); insert p;
     lib__Thing__c q = [SELECT (SELECT Id FROM lib__Parts__r) FROM lib__Thing__c];
     System.assertEquals(1, q.lib__Parts__r.size());
     insert new lib__Conf__c(SetupOwnerId = UserInfo.getOrganizationId(), lib__Flag__c = true);
     System.assertEquals(true, lib__Conf__c.getOrgDefaults().lib__Flag__c); System.assertEquals('main', lib__Rule__mdt.getInstance('Main').lib__Kind__c);
     System.assertEquals('hello', Label.lib.Greeting);`,
    `System.assertEquals('lib__Thing__c', Schema.SObjectType.lib__Thing__c.getLocalName());`,
    `System.assertEquals('Thing__c', lib.Helper.localNames());`,
    `System.assertEquals('Account', Schema.SObjectType.Account.getLocalName());`,
    `System.assertEquals('Val__c', lib.Helper.fieldLocalName());`,
    `System.assertEquals('lib__Val__c', Schema.SObjectType.lib__Thing__c.fields.lib__Val__c.getLocalName());`,
  ),
);
put('force-app/objects/Mine__c/Mine__c.object-meta.xml', object());
put('force-app/objects/Mine__c/fields/Val__c.field-meta.xml', field('Val__c'));
put('force-app/classes/Mine.cls', `public class Mine { public static String who() { return 'mine'; } }`);
put(
  'force-app/classes/OwnTest.cls',
  test(
    'OwnTest',
    `insert new Mine__c(Name = 'a', Val__c = 'v'); insert new own__Mine__c(Name = 'b', own__Val__c = 'w');
     System.assertEquals(2, [SELECT COUNT() FROM own__Mine__c]); System.assertEquals('w', [SELECT own__Val__c FROM Mine__c WHERE Name = 'b'].Val__c);`,
    `System.assertEquals('mine', Mine.who());
     Mine__c m = new Mine__c(Name = 'c', own__Val__c = 'x'); System.assertEquals('x', m.Val__c); System.assertEquals('x', m.own__Val__c);
     System.assertEquals('Mine__c', Schema.SObjectType.own__Mine__c.getName());`,
  ),
);

const refusingTrigger = (name: string, on: string) => put(`force-app/triggers/${name}.trigger`, `trigger ${name} on ${on} (before insert) { Trigger.new[0].addError('${name} ran'); }`);
for (const name of ['Told__c', 'Hidden__c', 'Plain__c']) put(`force-app/objects/${name}/${name}.object-meta.xml`, object());
refusingTrigger('ToldTrigger', 'own__Told__c');
refusingTrigger('HiddenTrigger', 'own__Hidden__c');
refusingTrigger('PlainTrigger', 'Plain__c');
const assertRefusedBy = (record: string, by: string) => `Database.SaveResult r = Database.insert(${record}, false); System.assertEquals('${by} ran', r.isSuccess() ? 'saved' : r.getErrors()[0].getMessage());`;
put(
  'force-app/classes/TriggerTest.cls',
  test(
    'TriggerTest',
    assertRefusedBy(`new Told__c(Name = 'a')`, 'ToldTrigger'),
    assertRefusedBy(`new own__Told__c(Name = 'a')`, 'ToldTrigger'),
    assertRefusedBy(`new own__Plain__c(Name = 'a')`, 'PlainTrigger'),
    assertRefusedBy(`(SObject) Type.forName('Hid' + 'den__c').newInstance()`, 'HiddenTrigger'),
  ),
);

const value = (name: string, text: string) => `<values><field>${name}</field><value xsi:type="xsd:string" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">${text}</value></values>`;
const record = (...values: string[]) => `<CustomMetadata ${NS}><label>All</label>${values.join('')}</CustomMetadata>`;
put(`${PKG}/objects/Setting__mdt/Setting__mdt.object-meta.xml`, `<CustomObject ${NS}><label>Setting</label><pluralLabel>Settings</pluralLabel></CustomObject>`);
for (const name of ['Value__c', 'Other__c', 'Kept__c']) put(`${PKG}/objects/Setting__mdt/fields/${name}.field-meta.xml`, field(name));
put(`${PKG}/customMetadata/Setting.All.md-meta.xml`, record(value('Other__c', 'package'), value('Kept__c', 'package')));
put('force-app/customMetadata/lib__Setting.lib__All.md-meta.xml', record(value('lib__Value__c', 'project'), value('lib__Other__c', 'project')));
put(
  'force-app/classes/OverrideTest.cls',
  test(
    'OverrideTest',
    `List<String> read = new List<String>();
     for (lib__Setting__mdt s : [SELECT QualifiedApiName, lib__Value__c, lib__Other__c, lib__Kept__c FROM lib__Setting__mdt]) read.add(s.QualifiedApiName + ':' + s.lib__Value__c + ':' + s.lib__Other__c + ':' + s.lib__Kept__c);
     System.assertEquals(new List<String>{ 'lib__All:project:project:package' }, read);`,
  ),
);

const flags = { sources: [{ path: join(dir, 'pkg/src'), namespace: 'lib' }] };
const outcomes = (cls: string) => {
  const r = openSession({ folder: dir, flags }).run(cls);
  return r.status === 'compile-error' ? [`compile-error: ${r.compileProblem}`] : r.methods.map((m) => `${m.name}: ${m.outcome}${m.message ? ` ${m.message}` : ''}${m.notImplemented ? ` not implemented: ${m.notImplemented}` : ''}`);
};

describe('a namespaced source folder', () => {
  it('serves the project the package under its prefix, with lib.Name for a class', () => {
    expect(outcomes('OutsideTest')).toEqual(['m0: Pass', 'm1: Pass', 'm10: Pass', 'm11: Pass', 'm2: Pass', 'm3: Pass', 'm4: Pass', 'm5: Pass', 'm6: Pass', 'm7: Pass', 'm8: Pass', 'm9: Pass']);
  });

  it("reads the project's record of one of the package's names over the package's, keeping what it leaves out", () => {
    expect(outcomes('OverrideTest')).toEqual(['m0: Pass']);
  });

  it('lets the project name its own members with or without its own namespace', () => {
    expect(outcomes('OwnTest')).toEqual(['m0: Pass', 'm1: Pass']);
  });

  it('runs a trigger whose object is written with or without the own namespace, however the save names it', () => {
    expect(outcomes('TriggerTest')).toEqual(['m0: Pass', 'm1: Pass', 'm2: Pass', 'm3: Pass']);
  });
});
