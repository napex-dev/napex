// The places of access, sharing and roll-ups no org has been asked about: each stops with the feature's name, and code that does not reach it runs.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { assembleRun, openProject } from '@napex/project';

const root = mkdtempSync(join(tmpdir(), 'napex-access-gaps-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const field = (of: string, name: string, body: string) => write(`force-app/objects/${of}/fields/${name}.field-meta.xml`, `<CustomField ${NS}><fullName>${name}</fullName><label>${name}</label>${body}</CustomField>`);
const object = (name: string, sharing: string) =>
  write(`force-app/objects/${name}/${name}.object-meta.xml`, `<CustomObject ${NS}><label>${name}</label><nameField><label>Name</label><type>Text</type></nameField><sharingModel>${sharing}</sharingModel></CustomObject>`);
const rollup = (name: string, operation: string, on: string, value: string) =>
  field('Box__c', name, `<type>Summary</type><summaryForeignKey>Item__c.Box__c</summaryForeignKey><summaryOperation>count</summaryOperation><summaryFilterItems><field>Item__c.${on}</field><operation>${operation}</operation><value>${value}</value></summaryFilterItems>`);

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }], apexTestAccess: { permissionSets: ['Listed'] } }));
write('force-app/permissionsets/Listed.permissionset-meta.xml', `<PermissionSet ${NS}><label>Listed</label></PermissionSet>`);
write('force-app/objects/Campaign/Campaign.object-meta.xml', `<CustomObject ${NS}><sharingModel>Private</sharingModel></CustomObject>`);
object('Box__c', 'ReadWrite');
object('Item__c', 'ControlledByParent');
field('Item__c', 'Box__c', '<type>MasterDetail</type><referenceTo>Box__c</referenceTo><relationshipName>Items</relationshipName>');
field('Item__c', 'Kind__c', '<type>Text</type><length>20</length>');
rollup('Plain__c', 'equals', 'Kind__c', 'a');
object('Crate__c', 'ReadWrite');
object('Thing__c', 'ControlledByParent');
field('Thing__c', 'Crate__c', '<type>MasterDetail</type><referenceTo>Crate__c</referenceTo><relationshipName>Things</relationshipName>');
field('Thing__c', 'Kind__c', '<type>Text</type><length>20</length>');
field('Crate__c', 'Quoted__c', '<type>Summary</type><summaryForeignKey>Thing__c.Crate__c</summaryForeignKey><summaryOperation>count</summaryOperation><summaryFilterItems><field>Thing__c.Kind__c</field><operation>equals</operation><value>a,&quot;b&quot;</value></summaryFilterItems>');
write(
  'force-app/classes/Gaps.cls',
  `@IsTest private class Gaps {
  static User readOnly() {
    User u = new User(Username = 'ro@napex.example', LastName = 'Ro', Email = 'ro@example.com', Alias = 'ro', TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Read Only'].Id);
    insert u;
    return u;
  }
  @IsTest static void readOnlyRead() { System.runAs(readOnly()) { List<Account> a = [SELECT Id FROM Account WITH USER_MODE]; } }
  @IsTest static void readOnlyGrants() { List<ObjectPermissions> p = [SELECT SObjectType FROM ObjectPermissions WHERE Parent.Profile.Name = 'Read Only']; }
  @IsTest static void readOnlyUnused() { System.runAs(readOnly()) { System.assertEquals(0, [SELECT COUNT() FROM Account WITH SYSTEM_MODE]); } }
  @IsTest static void quotedList() { Crate__c c = new Crate__c(); insert c; insert new Thing__c(Crate__c = c.Id, Kind__c = 'a'); System.debug([SELECT Quoted__c FROM Crate__c]); }
  @IsTest static void plainRollup() { Box__c b = new Box__c(); insert b; insert new Item__c(Box__c = b.Id, Kind__c = 'a'); System.assertEquals(1, [SELECT Plain__c FROM Box__c].Plain__c); }
  @IsTest static void listedNotAssigned() { System.assertEquals(0, [SELECT COUNT() FROM PermissionSetAssignment WHERE PermissionSet.Name = 'Listed']); }
  @IsTest static void hoursUnread() { insert new BusinessHours(Name = 'x', IsDefault = true, TimeZoneSidKey = 'GMT'); Case c = new Case(); insert c; c.Subject = 'x'; update c; }
  @IsTest static void hoursFilled() { insert new BusinessHours(Name = 'x', IsDefault = true, TimeZoneSidKey = 'GMT'); Case c = new Case(); insert c; System.debug([SELECT BusinessHoursId FROM Case]); }
  @IsTest static void campaignOwnerRow() { insert new Campaign(Name = 'c'); }
}
`,
);

const project = openProject(root);
const run = assembleRun(project);
const outcomes = new Map(run.forClass('Gaps', () => {}).runTests('Gaps').methods.map((m) => [m.name.toLowerCase(), m]));
const of = (name: string) => outcomes.get(name.toLowerCase())!;

describe('access, sharing and roll-up places that are not recorded', () => {
  it.each([
    ['readOnlyRead', 'the permissions of the Read Only profile'],
    ['readOnlyGrants', 'the ObjectPermissions rows of the Read Only profile'],
    ['quotedList', 'a filter value with quotes inside a list'],
    ['hoursFilled', 'the BusinessHoursId the org fills on a new Case'],
    ['campaignOwnerRow', 'the owner share row of Campaign'],
  ])('%s stops with the name of the feature', (name, feature) => {
    expect(of(name).notImplemented).toContain(feature);
  });

  it.each(['readOnlyUnused', 'plainRollup', 'listedNotAssigned', 'hoursUnread'])('%s runs', (name) => {
    expect([of(name).outcome, of(name).message]).toEqual(['Pass', null]);
  });
});
