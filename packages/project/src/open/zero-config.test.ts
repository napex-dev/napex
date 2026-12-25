import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkProject } from '../check/index.ts';
import { openProject } from '../open/index.ts';
import { outcomes, projectFolder as sfdx, testRun } from '../../test/project-folder.ts';

const PASSING = '@IsTest class OneTest { @IsTest static void t() { System.assert(true); } }';
const CLASSES = 'force-app/main/default/classes';
const FIELD = (name: string) => `<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>${name}</fullName><label>${name}</label><type>Text</type><length>20</length></CustomField>`;

describe('zero-config napex', () => {
  it('runs a test from a subfolder of an sfdx project with no flags', async () => {
    const dir = sfdx({
      [`${CLASSES}/TierTest.cls`]: '@IsTest class TierTest { @IsTest static void t() { Account a = new Account(Name = \'x\', Tier__c = \'gold\'); insert a; System.assertEquals(\'gold\', [SELECT Tier__c FROM Account].Tier__c); } }',
      'force-app/main/default/objects/Account/fields/Tier__c.field-meta.xml': FIELD('Tier__c'),
    });
    expect(await outcomes(join(dir, 'force-app/main'), 'TierTest')).toEqual(['Pass']);
  });

  it('says when it uses the closest standard schema', async () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: PASSING }, '30.0');
    const { passed, warnings } = await testRun(dir, 'OneTest');
    expect(warnings).toEqual(['no standard schema for API version 30.0: using the closest, 68.0']);
    expect(passed).toBe(true);
  });

  it('refuses a folder with no sfdx-project.json above it, and names it', async () => {
    const bare = mkdtempSync(join(tmpdir(), 'napex-bare-'));
    expect(() => openProject(bare)).toThrow(`no sfdx-project.json in ${bare}`);
  });

  it('writes nothing into the project during a run', async () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: PASSING });
    const list = () => readdirSync(dir, { recursive: true }).sort();
    const before = list();
    expect((await testRun(dir, 'OneTest')).passed).toBe(true);
    expect((await testRun(dir, 'OneTest', { targets: [], all: true })).passed).toBe(true);
    expect(list()).toEqual(before);
  });

  it('saves records of a custom object, a history object and an event that only source has', async () => {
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
    expect(await outcomes(dir, 'ThingTest')).toEqual(['Pass']);
  });

  it('stops with a Gap naming a standard object the standard schema lacks', async () => {
    const dir = sfdx({
      [`${CLASSES}/GapTest.cls`]: '@IsTest class GapTest { @IsTest static void t() { SObject o = new NoSuchStandardThing(Tier__c = \'a\'); insert o; } }',
      'force-app/main/default/objects/NoSuchStandardThing/fields/Tier__c.field-meta.xml': FIELD('Tier__c'),
    });
    const { passed, classes } = await testRun(dir, 'GapTest');
    expect(classes[0]!.methods[0]!.notImplemented).toContain('NoSuchStandardThing');
    expect(passed).toBe(false);
  });

  it('queries the custom metadata records of source, each with an Id', async () => {
    const dir = sfdx({
      'force-app/main/default/objects/Setting__mdt/Setting__mdt.object-meta.xml': '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Setting</label></CustomObject>',
      'force-app/main/default/customMetadata/Setting.One.md-meta.xml': '<CustomMetadata xmlns="http://soap.sforce.com/2006/04/metadata"><label>One</label></CustomMetadata>',
      [`${CLASSES}/MdtTest.cls`]: '@IsTest class MdtTest { @IsTest static void t() { List<Setting__mdt> l = [SELECT Id, DeveloperName FROM Setting__mdt]; System.assertEquals(1, l.size()); System.assertNotEquals(null, l[0].Id); System.assertEquals(l[0].Id, Setting__mdt.getInstance(\'One\').Id); } }',
    });
    expect(await outcomes(dir, 'MdtTest')).toEqual(['Pass']);
  });

  it('names that object in the Gap whatever the code does with it, not only when it saves one', async () => {
    const files = { 'force-app/main/default/objects/NoSuchStandardThing/fields/Tier__c.field-meta.xml': FIELD('Tier__c') };
    for (const body of ["SObject o = new NoSuchStandardThing(Tier__c = 'a');", 'List<SObject> l = [SELECT Tier__c FROM NoSuchStandardThing];', "SObject o = Schema.getGlobalDescribe().get('NoSuchStandardThing').newSObject();"]) {
      const dir = sfdx({ ...files, [`${CLASSES}/GapTest.cls`]: `@IsTest class GapTest { @IsTest static void t() { ${body} } }` });
      const method = (await testRun(dir, 'GapTest')).classes[0]!.methods[0]!;
      expect(method.notImplemented, body).toContain('NoSuchStandardThing is a standard object the standard schema does not have');
    }
    const listing = sfdx({ ...files, [`${CLASSES}/GapTest.cls`]: "@IsTest class GapTest { @IsTest static void t() { Integer n = 0; for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) { if (t.getDescribe().getName() == 'NoSuchStandardThing') n++; } System.assertEquals(1, n); } }" });
    expect(await outcomes(listing, 'GapTest')).toEqual(['Pass']);
    const dir = sfdx({ ...files, [`${CLASSES}/GapTest.cls`]: '@IsTest class GapTest {}' });
    expect((await checkProject({ folder: dir })).missing).toEqual([]);
  });
});
