import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';

// The running user and the setup records come built in (docs/adr/0029): no org, no seed.


const META = 'force-app/main/default';

function project(test: string, files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-user-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  put(dir, `${META}/classes/UserTest.cls`, `@IsTest class UserTest { ${test} }`);
  put(dir, `${META}/permissionsets/Sales.permissionset-meta.xml`, '<PermissionSet><label>Sales</label></PermissionSet>');
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

function testOutcomes(dir: string, ...args: string[]) {
  const r = spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, 'test', 'UserTest', '--json', ...args], { cwd: dir, encoding: 'utf8' });
  const out = JSON.parse(r.stdout) as { methods?: { name: string; outcome: string; message: string | null }[]; error?: string };
  return out.methods?.map((m) => `${m.name}: ${m.outcome}${m.message ? ` (${m.message})` : ''}`) ?? [out.error ?? r.stderr];
}

describe('the running user and setup records', () => {
  it('finds the System Administrator profile with no seed', () => {
    const dir = project(`@IsTest static void t() { System.assertEquals(1, [SELECT Id FROM Profile WHERE Name = 'System Administrator'].size()); System.assertEquals('System Administrator', [SELECT Profile.Name FROM User WHERE Id = :UserInfo.getUserId()].Profile.Name); }`);
    expect(testOutcomes(dir)).toEqual(['t: Pass']);
  });

  it('shapes UserInfo by --user-name and shows --assign-perms assignments', () => {
    const dir = project(`@IsTest static void t() {
      System.assertEquals('ada@example.com', UserInfo.getUserName());
      System.assertEquals(1, [SELECT Id FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId() AND PermissionSet.Name = 'Sales'].size());
    }`);
    expect(testOutcomes(dir, '--user-name', 'ada@example.com', '--assign-perms', 'Sales')).toEqual(['t: Pass']);
    expect(testOutcomes(dir)[0]).toContain('t: Fail');
  });

  it('has the Organization row of the run: its Id, IsSandbox, the type, and the locale and time zone of the flags', () => {
    const dir = project(`@IsTest static void t() {
      Organization o = [SELECT Id, IsSandbox, OrganizationType, DefaultLocaleSidKey, TimeZoneSidKey, LanguageLocaleKey FROM Organization];
      System.assertEquals(UserInfo.getOrganizationId(), o.Id);
      System.assertEquals(true, o.IsSandbox);
      System.assertEquals('Developer Edition', o.OrganizationType);
      System.assertEquals('da_DK', o.DefaultLocaleSidKey);
      System.assertEquals('Europe/Copenhagen', o.TimeZoneSidKey);
      System.assertEquals('en_US', o.LanguageLocaleKey);
    }`);
    expect(testOutcomes(dir, '--locale', 'da_DK', '--timezone', 'Europe/Copenhagen')).toEqual(['t: Pass']);
    const plain = project(`@IsTest static void t() { Organization o = [SELECT DefaultLocaleSidKey, TimeZoneSidKey FROM Organization]; System.assertEquals('en_US', o.DefaultLocaleSidKey); System.assertEquals('GMT', o.TimeZoneSidKey); }`);
    expect(testOutcomes(plain)).toEqual(['t: Pass']);
  });

  it('has a source permission set as a setup record by its name', () => {
    const dir = project(`@IsTest static void t() { System.assertEquals('Sales', [SELECT Name FROM PermissionSet WHERE Name = 'Sales'].Name); }`);
    expect(testOutcomes(dir)).toEqual(['t: Pass']);
  });

  it('shows a seeded setup object to every test and a seeded Account only to SeeAllData', () => {
    const dir = project(
      `@IsTest static void plain() { System.assertEquals(1, [SELECT Id FROM UserRole WHERE DeveloperName = 'Boss'].size()); System.assertEquals(0, [SELECT Id FROM Account].size()); }
       @IsTest(SeeAllData=true) static void all() { System.assertEquals(1, [SELECT Id FROM Account].size()); }`,
      { 'seed/UserRole.csv': 'Name,DeveloperName\nBoss,Boss\n', 'seed/Account.csv': 'Name\nAcme\n' },
    );
    expect(testOutcomes(dir, '--seed', 'seed')).toEqual(['all: Pass', 'plain: Pass']);
  });

  it('reads --seed from .napexrc, relative to that file, and --seed on the command line wins', () => {
    const dir = project(
      `@IsTest(SeeAllData=true) static void all() { System.assertEquals(1, [SELECT Id FROM Account].size()); }`,
      { 'seed/Account.csv': 'Name\nAcme\n', 'other/Account.csv': 'Name\nA\nB\n', '.napexrc': '--seed seed\n' },
    );
    expect(testOutcomes(dir)).toEqual(['all: Pass']);
    expect(testOutcomes(dir, '--seed', 'other')[0]).toContain('all: Fail');
  });

  it('ignores a --seed line of .napexrc for a command that does not take it', () => {
    const dir = project(`@IsTest static void t() { System.assert(true); }`, { '.napexrc': '--seed nowhere\n' });
    const r = spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, 'gaps', 'UserTest', '--json'], { cwd: dir, encoding: 'utf8' });
    expect(r.status).toBe(0);
  });

  // docs/adr/0036: an administrator is held to custom field permissions only where the org's own list gives the profile a set; source never does.
  it('does not hold the administrator to a custom field in user mode by its source profile', () => {
    const XML = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
    const fieldPermission = (field: string) => `<fieldPermissions><editable>true</editable><field>${field}</field><readable>true</readable></fieldPermissions>`;
    const files = (profileBody: string) => ({
      [`${META}/objects/Thing__c/Thing__c.object-meta.xml`]: `<CustomObject ${XML}><label>Thing</label><pluralLabel>Things</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel></CustomObject>`,
      [`${META}/objects/Thing__c/fields/Note__c.field-meta.xml`]: `<CustomField ${XML}><fullName>Note__c</fullName><label>Note</label><type>Text</type><length>10</length></CustomField>`,
      [`${META}/objects/Thing__c/fields/Other__c.field-meta.xml`]: `<CustomField ${XML}><fullName>Other__c</fullName><label>Other</label><type>Text</type><length>10</length></CustomField>`,
      [`${META}/profiles/Admin.profile-meta.xml`]: `<Profile ${XML}><custom>false</custom>${profileBody}</Profile>`,
    });
    const test = `@IsTest static void t() { insert as user new Thing__c(Name = 'a', Note__c = 'x'); }`;
    // A retrieved profile names only the fields retrieved with it: what it leaves out, Note__c here, says nothing.
    expect(testOutcomes(project(test, files('')))).toEqual(['t: Pass']);
    expect(testOutcomes(project(test, files(fieldPermission('Thing__c.Other__c'))))).toEqual(['t: Pass']);
    // So is a runAs of the run's own user (Nebula Logger's tests do this).
    const runAsSelf = `@IsTest static void t() { System.runAs(new User(Id = UserInfo.getUserId())) { insert new Thing__c(Name = 'a', Note__c = 'x'); } }`;
    expect(testOutcomes(project(runAsSelf, files('')))).toEqual(['t: Pass']);
  });
});
