import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { assembleRun, openProject } from '@napex/project';

const roots: string[] = [];
afterAll(() => roots.forEach((root) => rmSync(root, { recursive: true, force: true })));

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const TEST_CLASS = `@IsTest private class ReadOnly {
  @IsTest static void absent() {
    System.assertEquals(0, [SELECT COUNT() FROM Profile WHERE Name = 'Read Only']);
    System.assertEquals(0, [SELECT COUNT() FROM PermissionSet WHERE Profile.Name = 'Read Only']);
    System.assertEquals(0, [SELECT COUNT() FROM ObjectPermissions WHERE Parent.Profile.Name = 'Read Only']);
  }
  @IsTest static void assigned() { Profile p = [SELECT Id FROM Profile WHERE Name = 'Read Only']; }
  @IsTest static void listed() {
    ObjectPermissions o = [SELECT SObjectType, PermissionsRead, PermissionsEdit FROM ObjectPermissions WHERE Parent.Profile.Name = 'Read Only'];
    System.assertEquals('Account', o.SObjectType);
    System.assert(o.PermissionsRead && !o.PermissionsEdit);
  }
  @IsTest static void restricted() {
    User u = new User(Username = 'ro@napex.example', LastName = 'Ro', Email = 'ro@example.com', Alias = 'ro', TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Read Only'].Id);
    insert u;
    System.runAs(u) {
      System.assertEquals(0, [SELECT COUNT() FROM Account WITH USER_MODE]);
      System.assert(!Schema.SObjectType.Account.isCreateable());
      System.assert(!Schema.SObjectType.Contact.isAccessible());
    }
  }
}`;

function outcomesOf(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'napex-read-only-'));
  roots.push(root);
  const all = { 'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }), 'force-app/classes/ReadOnly.cls': TEST_CLASS, ...files };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  const methods = assembleRun(openProject(root)).forClass('ReadOnly', () => {}).runTests('ReadOnly').methods;
  return (name: string) => {
    const method = methods.find((m) => m.name === name)!;
    return [method.outcome, method.message];
  };
}

describe('the Read Only profile (case soql/498)', () => {
  it('is not in an org whose source does not define it', () => {
    const of = outcomesOf({});
    expect(of('absent')).toEqual(['Pass', null]);
    expect(of('assigned')).toEqual(['Fail', 'System.QueryException: List has no rows for assignment to SObject']);
  });

  it('is a custom profile with the grants its source lists', () => {
    const of = outcomesOf({
      'force-app/profiles/Read Only.profile-meta.xml': `<Profile ${NS}><custom>true</custom><userLicense>Salesforce</userLicense><objectPermissions><object>Account</object><allowRead>true</allowRead><allowCreate>false</allowCreate><allowEdit>false</allowEdit><allowDelete>false</allowDelete><viewAllRecords>false</viewAllRecords><modifyAllRecords>false</modifyAllRecords></objectPermissions></Profile>`,
    });
    expect(of('listed')).toEqual(['Pass', null]);
    expect(of('restricted')).toEqual(['Pass', null]);
  });
});
