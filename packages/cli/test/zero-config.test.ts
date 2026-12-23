import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';


function sfdx(files: Record<string, string>, sourceApiVersion = '68.0') {
  const dir = mkdtempSync(join(tmpdir(), 'napex-zero-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

const napex = (cwd: string, ...args: string[]) =>
  spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, ...args], { cwd, encoding: 'utf8' });

const CLASSES = 'force-app/main/default/classes';
const FIELD = (name: string) => `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>${name}</fullName><label>${name}</label><type>Text</type><length>20</length></CustomField>`;

describe('zero-config napex', () => {
  it('runs a test from a subfolder of an sfdx project with no flags', () => {
    const dir = sfdx({
      [`${CLASSES}/TierTest.cls`]: '@IsTest class TierTest { @IsTest static void t() { Account a = new Account(Name = \'x\', Tier__c = \'gold\'); insert a; System.assertEquals(\'gold\', [SELECT Tier__c FROM Account].Tier__c); } }',
      'force-app/main/default/objects/Account/fields/Tier__c.field-meta.xml': FIELD('Tier__c'),
    });
    const r = napex(join(dir, 'force-app/main'), 'test', 'TierTest', '--json');
    expect(r.stderr).toBe('');
    expect(JSON.parse(r.stdout).methods.map((m: { outcome: string }) => m.outcome)).toEqual(['Pass']);
    expect(r.status).toBe(0);
  });

  it('runs a script and many test classes with no flags', () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: '@IsTest class OneTest { @IsTest static void t() { System.assert(true); } }' });
    writeFileSync(join(dir, 'hello.apex'), 'System.debug(\'hi\');');
    expect(napex(dir, 'run', 'hello.apex', '--json').status).toBe(0);
    const many = napex(dir, 'test', '--all', '--json');
    expect(many.status).toBe(0);
  });

  it('is a one-line usage error naming the folder when there is no sfdx-project.json', () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-bare-'));
    const r = napex(dir, 'test', 'FooTest');
    expect(r.status).toBe(2);
    expect(r.stderr.trim().split('\n')).toHaveLength(1);
    expect(r.stderr).toContain(dir);
  });

  it('says when it uses the closest standard schema', () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: '@IsTest class OneTest { @IsTest static void t() { System.assert(true); } }' }, '30.0');
    const r = napex(dir, 'test', 'OneTest');
    expect(r.stderr).toContain('no standard schema for API version 30.0: using the closest, 68.0');
    expect(r.status).toBe(0);
  });

  it('writes nothing into the project during a run', () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: '@IsTest class OneTest { @IsTest static void t() { System.assert(true); } }' });
    const list = () => readdirSync(dir, { recursive: true }).sort();
    const before = list();
    expect(napex(dir, 'test', 'OneTest').status).toBe(0);
    expect(napex(dir, 'test', '--all').status).toBe(0);
    expect(list()).toEqual(before);
  });

  it('saves records of a custom object, a history object and an event that only source has', () => {
    const OBJECT = (extra: string) => `<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>X</label>${extra}</CustomObject>`;
    const dir = sfdx({
      'force-app/main/default/objects/Thing__c/Thing__c.object-meta.xml': OBJECT('<enableHistory>true</enableHistory><sharingModel>Private</sharingModel>'),
      'force-app/main/default/objects/Fired__e/Fired__e.object-meta.xml': OBJECT('<eventType>StandardVolume</eventType>'),
      [`${CLASSES}/ThingTest.cls`]: `@IsTest class ThingTest { @IsTest static void t() {
        Thing__c t = new Thing__c(Name = 'a'); insert t;
        System.assertEquals(1, [SELECT COUNT() FROM Thing__c]);
        System.assertEquals(Thing__c.SObjectType.getDescribe().getKeyPrefix(), String.valueOf(t.Id).substring(0, 3));
        System.assertEquals(1, Thing__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().size());
        System.assertEquals(1, [SELECT COUNT() FROM Thing__Share]);
        System.assertEquals(true, EventBus.publish(new Fired__e()).isSuccess());
        System.assertNotEquals(null, Url.getOrgDomainUrl());
      } }`,
    });
    const r = napex(dir, 'test', 'ThingTest');
    expect(r.stdout).toContain('1 pass');
    expect(r.status).toBe(0);
  });

  it('stops with a Gap naming a standard object the standard schema lacks', () => {
    const dir = sfdx({
      [`${CLASSES}/GapTest.cls`]: '@IsTest class GapTest { @IsTest static void t() { SObject o = new NoSuchStandardThing(Tier__c = \'a\'); insert o; } }',
      'force-app/main/default/objects/NoSuchStandardThing/fields/Tier__c.field-meta.xml': FIELD('Tier__c'),
    });
    const r = napex(dir, 'test', 'GapTest', '--json');
    const method = JSON.parse(r.stdout).methods[0];
    expect(method.notImplemented).toContain('NoSuchStandardThing');
    expect(r.status).toBe(1);
  });

  it('queries the custom metadata records of source, each with an Id', () => {
    const dir = sfdx({
      'force-app/main/default/objects/Setting__mdt/Setting__mdt.object-meta.xml': '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Setting</label></CustomObject>',
      'force-app/main/default/customMetadata/Setting.One.md-meta.xml': '<CustomMetadata xmlns="http://soap.sforce.com/2006/04/metadata"><label>One</label></CustomMetadata>',
      [`${CLASSES}/MdtTest.cls`]: '@IsTest class MdtTest { @IsTest static void t() { List<Setting__mdt> l = [SELECT Id, DeveloperName FROM Setting__mdt]; System.assertEquals(1, l.size()); System.assertNotEquals(null, l[0].Id); System.assertEquals(l[0].Id, Setting__mdt.getInstance(\'One\').Id); } }',
    });
    const r = napex(dir, 'test', 'MdtTest', '--json');
    expect(JSON.parse(r.stdout).methods[0]).toMatchObject({ outcome: 'Pass' });
  });

  it('names that object in the Gap whatever the code does with it, not only when it saves one', () => {
    const files = { 'force-app/main/default/objects/NoSuchStandardThing/fields/Tier__c.field-meta.xml': FIELD('Tier__c') };
    for (const body of ["SObject o = new NoSuchStandardThing(Tier__c = 'a');", 'List<SObject> l = [SELECT Tier__c FROM NoSuchStandardThing];', "SObject o = Schema.getGlobalDescribe().get('NoSuchStandardThing').newSObject();"]) {
      const dir = sfdx({ ...files, [`${CLASSES}/GapTest.cls`]: `@IsTest class GapTest { @IsTest static void t() { ${body} } }` });
      const method = JSON.parse(napex(dir, 'test', 'GapTest', '--json').stdout).methods[0];
      expect(method.notImplemented, body).toContain('NoSuchStandardThing is a standard object the standard schema does not have');
    }
    // Only listing it among the org's objects, with its name, is not using it.
    const listing = sfdx({ ...files, [`${CLASSES}/GapTest.cls`]: "@IsTest class GapTest { @IsTest static void t() { Integer n = 0; for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) { if (t.getDescribe().getName() == 'NoSuchStandardThing') n++; } System.assertEquals(1, n); } }" });
    expect(JSON.parse(napex(listing, 'test', 'GapTest', '--json').stdout).methods[0]).toMatchObject({ outcome: 'Pass' });
    // check does not report it: its source is in the folder, so a retrieve has nothing more to return.
    const dir = sfdx({ ...files, [`${CLASSES}/GapTest.cls`]: '@IsTest class GapTest {}' });
    expect(JSON.parse(napex(dir, 'check', '--json').stdout).missing).toEqual([]);
  });
});
