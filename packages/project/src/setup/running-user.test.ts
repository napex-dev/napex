import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flagsOf, projectFolder, testRun } from '../../test/project-folder.ts';

const META = 'force-app/main/default';

function project(test: string, files: Record<string, string> = {}) {
  return projectFolder({
    [`${META}/classes/UserTest.cls`]: `@IsTest class UserTest { ${test} }`,
    [`${META}/permissionsets/Sales.permissionset-meta.xml`]: '<PermissionSet><label>Sales</label></PermissionSet>',
    ...files,
  });
}

async function testOutcomes(dir: string, ...args: string[]) {
  const at = args.indexOf('--seed');
  const seedDir = at < 0 ? undefined : join(dir, args[at + 1]!);
  const flags = flagsOf(dir, ...args.filter((_, i) => at < 0 || (i !== at && i !== at + 1)));
  const { classes } = await testRun(dir, 'UserTest', { flags, seedDir });
  return classes[0]!.methods.map((m) => `${m.name}: ${m.outcome}${m.message ? ` (${m.message})` : ''}`);
}

describe('the running user and setup records', () => {
  it('finds the System Administrator profile with no seed', async () => {
    const dir = project(`@IsTest static void t() { System.assertEquals(1, [SELECT Id FROM Profile WHERE Name = 'System Administrator'].size()); System.assertEquals('System Administrator', [SELECT Profile.Name FROM User WHERE Id = :UserInfo.getUserId()].Profile.Name); }`);
    expect(await testOutcomes(dir)).toEqual(['t: Pass']);
  });

  it('shapes UserInfo by --user-name and shows --assign-perms assignments', async () => {
    const dir = project(`@IsTest static void t() {
      System.assertEquals('ada@example.com', UserInfo.getUserName());
      System.assertEquals(1, [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId() AND PermissionSet.Name = 'Sales'].size());
    }`);
    expect(await testOutcomes(dir, '--user-name', 'ada@example.com', '--assign-perms', 'Sales')).toEqual(['t: Pass']);
    expect((await testOutcomes(dir))[0]).toContain('t: Fail');
  });

  it('has the Organization row of the run: its Id, IsSandbox, the type, and the locale and time zone of the flags', async () => {
    const dir = project(`@IsTest static void t() {
      Organization o = [SELECT Id, IsSandbox, OrganizationType, DefaultLocaleSidKey, TimeZoneSidKey, LanguageLocaleKey FROM Organization];
      System.assertEquals(UserInfo.getOrganizationId(), o.Id);
      System.assertEquals(true, o.IsSandbox);
      System.assertEquals('Developer Edition', o.OrganizationType);
      System.assertEquals('da_DK', o.DefaultLocaleSidKey);
      System.assertEquals('Europe/Copenhagen', o.TimeZoneSidKey);
      System.assertEquals('en_US', o.LanguageLocaleKey);
    }`);
    expect(await testOutcomes(dir, '--locale', 'da_DK', '--timezone', 'Europe/Copenhagen')).toEqual(['t: Pass']);
    const plain = project(`@IsTest static void t() { Organization o = [SELECT DefaultLocaleSidKey, TimeZoneSidKey FROM Organization]; System.assertEquals('en_US', o.DefaultLocaleSidKey); System.assertEquals('GMT', o.TimeZoneSidKey); }`);
    expect(await testOutcomes(plain)).toEqual(['t: Pass']);
  });

  it('has a source permission set as a setup record by its name', async () => {
    const dir = project(`@IsTest static void t() { System.assertEquals('Sales', [SELECT Name FROM PermissionSet WHERE Name = 'Sales'].Name); }`);
    expect(await testOutcomes(dir)).toEqual(['t: Pass']);
  });

  it('shows a seeded setup object to every test and a seeded Account only to SeeAllData', async () => {
    const dir = project(
      `@IsTest static void plain() { System.assertEquals(1, [SELECT Id FROM UserRole WHERE DeveloperName = 'Boss'].size()); System.assertEquals(0, [SELECT Id FROM Account].size()); }
       @IsTest(SeeAllData=true) static void all() { System.assertEquals(1, [SELECT Id FROM Account].size()); }`,
      { 'seed/UserRole.csv': 'Name,DeveloperName\nBoss,Boss\n', 'seed/Account.csv': 'Name\nAcme\n' },
    );
    expect(await testOutcomes(dir, '--seed', 'seed')).toEqual(['all: Pass', 'plain: Pass']);
  });

  it('does not hold the administrator to a custom field in user mode by its source profile', async () => {
    const XML = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
    const fieldPermission = (field: string) => `<fieldPermissions><editable>true</editable><field>${field}</field><readable>true</readable></fieldPermissions>`;
    const files = (profileBody: string) => ({
      [`${META}/objects/Thing__c/Thing__c.object-meta.xml`]: `<CustomObject ${XML}><label>Thing</label><pluralLabel>Things</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel></CustomObject>`,
      [`${META}/objects/Thing__c/fields/Note__c.field-meta.xml`]: `<CustomField ${XML}><fullName>Note__c</fullName><label>Note</label><type>Text</type><length>10</length></CustomField>`,
      [`${META}/objects/Thing__c/fields/Other__c.field-meta.xml`]: `<CustomField ${XML}><fullName>Other__c</fullName><label>Other</label><type>Text</type><length>10</length></CustomField>`,
      [`${META}/profiles/Admin.profile-meta.xml`]: `<Profile ${XML}><custom>false</custom>${profileBody}</Profile>`,
    });
    const test = `@IsTest static void t() { insert as user new Thing__c(Name = 'a', Note__c = 'x'); }`;
    expect(await testOutcomes(project(test, files('')))).toEqual(['t: Pass']);
    expect(await testOutcomes(project(test, files(fieldPermission('Thing__c.Other__c'))))).toEqual(['t: Pass']);
    const runAsSelf = `@IsTest static void t() { System.runAs(new User(Id = UserInfo.getUserId())) { insert new Thing__c(Name = 'a', Note__c = 'x'); } }`;
    expect(await testOutcomes(project(runAsSelf, files('')))).toEqual(['t: Pass']);
  });
});
