// The user a preview runs as, and class access: who calls, what UserInfo and permissions then say, and which classes the user reaches (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { RUNNING_USER_ID } from '@napex/org/records';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';
import { openLiveOrg, type CallOutcome, type CallReport, type Json, type LiveOrg, type UserChoice } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-user-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;
const access = (name: string) => `<classAccesses><apexClass>${name}</apexClass><enabled>true</enabled></classAccesses>`;
const userPermission = (name: string) => `<userPermissions><enabled>true</enabled><name>${name}</name></userPermissions>`;

const WHO = `public with sharing class Who {
  @AuraEnabled public static Map<String, Object> me() {
    User u = [SELECT Id, Username, Profile.Name, UserRole.DeveloperName FROM User WHERE Id = :UserInfo.getUserId()];
    return new Map<String, Object>{
      'id' => UserInfo.getUserId(), 'username' => u.Username, 'profile' => u.Profile.Name, 'role' => u.UserRole?.DeveloperName,
      'zone' => UserInfo.getTimeZone().getID(), 'locale' => UserInfo.getLocale(),
      'approve' => FeatureManagement.checkPermission('Approve'),
      'createsAccount' => Schema.sObjectType.Account.isCreateable(), 'createsContact' => Schema.sObjectType.Contact.isCreateable()
    };
  }
  @AuraEnabled public static Id add(String name) { Thing__c t = new Thing__c(Name = name); insert t; return t.Id; }
  @AuraEnabled public static List<String> mine() {
    List<String> out = new List<String>();
    for (Thing__c t : [SELECT Name, OwnerId FROM Thing__c ORDER BY Name]) out.add(t.Name);
    return out;
  }
  @AuraEnabled public static String owner(Id id) { return [SELECT OwnerId FROM Thing__c WHERE Id = :id].OwnerId; }
  @AuraEnabled public static void contact() { insert as user new Contact(LastName = 'x'); }
  @AuraEnabled public static void later() { System.enqueueJob(new Stamp()); }
}`;

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/layouts/Thing__c-Thing__c Layout.layout-meta.xml', xml('Layout', '<layoutSections><label>Main</label><layoutColumns><layoutItems><behavior>Edit</behavior><field>Name</field></layoutItems></layoutColumns></layoutSections>'));
write('force-app/classes/Who.cls', WHO);
write('force-app/classes/Stamp.cls', `public class Stamp implements Queueable { public void execute(QueueableContext c) { insert new Thing__c(Name = 'job ' + UserInfo.getUserId()); } }`);
write('force-app/classes/Closed.cls', `public class Closed { @AuraEnabled public static String hi() { return new Inner().hi(); } public class Inner { public String hi() { return 'hi'; } } }`);
write(
  'force-app/objects/Thing__c/Thing__c.object-meta.xml',
  xml('CustomObject', '<label>Thing</label><pluralLabel>Things</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>Private</sharingModel>'),
);
write('force-app/customPermissions/Approve.customPermission-meta.xml', xml('CustomPermission', '<label>Approve</label>'));
write('force-app/roles/Seller.role-meta.xml', xml('Role', '<name>Seller</name>'));
const SALES = xml(
  'Profile',
  `<userLicense>Salesforce</userLicense>${access('Who')}${userPermission('ViewSetup')}
  <objectPermissions><object>Account</object><allowRead>true</allowRead><allowCreate>true</allowCreate></objectPermissions>
  <objectPermissions><object>Thing__c</object><allowRead>true</allowRead><allowCreate>true</allowCreate></objectPermissions>`,
);
write('force-app/profiles/Sales.profile-meta.xml', SALES);
write('force-app/permissionsets/Approver.permissionset-meta.xml', xml('PermissionSet', `<label>Approver</label><customPermissions><name>Approve</name><enabled>true</enabled></customPermissions>`));
write('force-app/permissionsets/Opener.permissionset-meta.xml', xml('PermissionSet', `<label>Opener</label>${access('Closed')}`));
write('force-app/permissionsetgroups/Both.permissionsetgroup-meta.xml', xml('PermissionSetGroup', '<label>Both</label><permissionSets>Approver</permissionSets><permissionSets>Opener</permissionSets>'));

const open = () => openProject(root, { timeZone: 'Europe/Paris' });
let org: LiveOrg;
beforeEach(() => {
  write('force-app/classes/Who.cls', WHO);
  write('force-app/profiles/Sales.profile-meta.xml', SALES);
  org = openLiveOrg(open, { seed: () => [] });
});

const report = (method: string, args: { [name: string]: Json } = {}, className = 'Who'): CallReport => org.call({ className, method, args, wire: false });
const value = (method: string, args: { [name: string]: Json } = {}, className = 'Who'): any => {
  const { outcome } = report(method, args, className);
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};
const body = (outcome: CallOutcome): any => (outcome.kind === 'error' ? outcome.error.body : outcome);
const become = (choice: UserChoice | undefined) => {
  const done = org.setUser(choice);
  if ('refused' in done) throw new Error(done.refused);
  return done.user;
};
const sales: UserChoice = { profile: 'Sales' };

describe('the user a preview runs as', () => {
  it('stamps a save with the user who makes it, after a save by another', () => {
    value('add', { name: 'first' });
    const sales = become({ profile: 'Sales' });
    const made = org.uiCall({ adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Thing__c', fields: { Name: 'second' } } } }).outcome;
    expect(made).toMatchObject({ kind: 'result' });
    const read = org.uiCall({ adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: (made as unknown as { value: { id: string } }).value.id, fields: ['Thing__c.CreatedById', 'Thing__c.LastModifiedById'] } }).outcome;
    expect(read).toMatchObject({ kind: 'result', value: { fields: { CreatedById: { value: sales.id }, LastModifiedById: { value: sales.id } } } });
    const by = org.uiCall({ adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: (made as unknown as { value: { id: string } }).value.id, fields: ['Thing__c.CreatedBy.Name'] } }).outcome as unknown as { value: { fields: { CreatedBy: { value: { lastModifiedById: string } } } } };
    expect(by.value.fields.CreatedBy.value.lastModifiedById).toBe(RUNNING_USER_ID);
  });

  it('is the user of the project flags until one is chosen', () => {
    expect(org.currentUser()).toMatchObject({ username: 'test-user@example.com', name: 'Test User', profile: 'System Administrator' });
    expect(value('me')).toMatchObject({ id: org.currentUser().id, profile: 'System Administrator' });
  });

  it('lists what can be chosen', () => {
    const choices = org.userChoices();
    expect(choices.users).toContainEqual({ username: 'test-user@example.com', name: 'Test User', profile: 'System Administrator' });
    expect(choices.profiles).toEqual(expect.arrayContaining(['Sales', 'System Administrator']));
    expect(choices.permissionSets).toEqual(['Approver', 'Opener']);
    expect(choices.permissionSetGroups).toEqual(['Both']);
    expect(choices.roles).toEqual(['Seller']);
  });

  it('is a made-up user that Apex can query, with its profile, sets and role', () => {
    const user = become({ profile: 'sales', permissionSets: ['Approver'], role: 'Seller' });
    expect(user).toMatchObject({ profile: 'Sales', customPermissions: ['Approve'], userPermissions: ['ViewSetup'] });
    expect(value('me')).toMatchObject({ id: user.id, username: user.username, profile: 'Sales', role: 'Seller', zone: 'Europe/Paris', locale: 'en_US', approve: true, createsAccount: true, createsContact: false });
    expect(org.currentUser()).toEqual(user);
  });

  it('takes the sets of a permission set group', () => {
    expect(become({ profile: 'Sales', permissionSetGroups: ['Both'] }).customPermissions).toEqual(['Approve']);
    expect(value('hi', {}, 'Closed')).toBe('hi');
  });

  it('keeps its Id while the choice stays the same, and another choice is another user', () => {
    const first = become(sales).id;
    value('me');
    const other = become({ profile: 'Sales', permissionSets: ['Approver'] }).id;
    expect(other).not.toBe(first);
    expect(become(sales).id).toBe(first);
  });

  it('owns what it inserts, and sharing and user mode apply to it; the data stays when the user changes', () => {
    const boss = value('add', { name: 'by admin' });
    const user = become(sales);
    const own = value('add', { name: 'by sales' });
    expect(value('mine')).toEqual(['by sales']);
    expect(body(report('contact').outcome).message).toBeDefined();
    become(undefined);
    expect(value('mine')).toEqual(['by admin', 'by sales']);
    expect(value('owner', { id: own })).toBe(user.id);
    expect(value('owner', { id: boss })).toBe(org.currentUser().id);
  });

  it('runs an async job as the user who queued it', () => {
    const user = become(sales);
    value('later');
    become(undefined);
    expect(org.runJobs().map((j) => j.outcome.kind)).toEqual(['result']);
    expect(value('mine')).toEqual([`job ${user.id}`]);
  });

  it('can be a user by username', () => {
    become(sales);
    const user = become({ username: 'TEST-USER@example.com' });
    expect(user.profile).toBe('System Administrator');
  });

  it('is refused when the choice names what is not there', () => {
    for (const choice of [{ username: 'nobody@example.com' }, { profile: 'Nope' }, { profile: 'Sales', permissionSets: ['Nope'] }, { profile: 'Sales', permissionSetGroups: ['Nope'] }, { profile: 'Sales', role: 'Nope' }]) {
      expect(org.setUser(choice)).toEqual({ refused: expect.stringMatching(/[Nn]o(body@example\.com|pe)/) });
    }
    expect(org.currentUser().profile).toBe('System Administrator');
  });

  it('is kept across reload and reset', () => {
    const user = become(sales);
    value('add', { name: 'kept' });
    org.reload();
    expect(value('me')).toMatchObject({ id: user.id });
    expect(value('mine')).toEqual(['kept']);
    org.reset();
    expect(value('me')).toMatchObject({ id: user.id });
    expect(value('mine')).toEqual([]);
  });

  it('names a seeded user without a Name by first and last name, or else by username', () => {
    const user = (n: number, fields: { [name: string]: string }) => {
      const id = `00500000000009${n}AAA`;
      return { sobject: 'User', id, fields: Object.entries({ Id: id, ...fields }).map(([name, v]) => ({ name, value: { t: 'String' as const, v } })) };
    };
    org = openLiveOrg(open, { seed: () => [user(1, { Username: 'ada@example.com', FirstName: 'Ada', LastName: 'Byron' }), user(2, { Username: 'bare@example.com' })] });
    expect(org.userChoices().users).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Ada Byron' }), expect.objectContaining({ name: 'bare@example.com', profile: '' })]));
    expect(become({ username: 'ada@example.com' }).name).toBe('Ada Byron');
  });

  it('says so when an edit removes the chosen profile,and works again when it is back', () => {
    become(sales);
    rmSync(join(root, 'force-app/profiles/Sales.profile-meta.xml'));
    org.reload();
    expect(report('me').outcome).toEqual({ kind: 'problem', message: expect.stringContaining('Sales') });
    expect(org.currentUser()).toMatchObject({ id: '', profile: 'Sales' });
    write('force-app/profiles/Sales.profile-meta.xml', SALES);
    org.reload();
    expect(value('me')).toMatchObject({ profile: 'Sales' });
  });

  it('warns that permissions of a profile the source does not hold are not checked', () => {
    become({ profile: 'Standard Platform User' });
    expect(report('me').warnings).toEqual(expect.arrayContaining([expect.stringMatching(/Standard Platform User.*not checked/)]));
  });
});

describe('class access', () => {
  it('refuses a class the profile does not give, with what the org says', () => {
    become(sales);
    const refused = report('hi', {}, 'Closed');
    expect(body(refused.outcome)).toEqual({ message: "You do not have access to the Apex class named 'Closed'." });
    expect(refused.warnings).toEqual(expect.arrayContaining([expect.stringContaining('not recorded')]));
    expect(value('me')).toBeDefined();
  });

  it('gives it through a permission set', () => {
    become({ profile: 'Sales', permissionSets: ['Opener'] });
    expect(report('hi', {}, 'Closed')).toMatchObject({ outcome: { kind: 'result', value: 'hi' }, warnings: [] });
  });

  it('lets an administrator, and a user with Author Apex, reach every class', () => {
    expect(value('hi', {}, 'Closed')).toBe('hi');
    write('force-app/profiles/Sales.profile-meta.xml', SALES.replace('<userLicense>', `${userPermission('AuthorApex')}<userLicense>`));
    org.reload();
    become(sales);
    expect(value('hi', {}, 'Closed')).toBe('hi');
  });

  it('runs with a warning when the source does not hold the profile', () => {
    become({ profile: 'Standard User' });
    const run = report('hi', {}, 'Closed');
    expect(run.outcome).toEqual({ kind: 'result', value: 'hi' });
    expect(run.warnings).toEqual(expect.arrayContaining([expect.stringMatching(/Standard User.*may refuse/)]));
  });

  it('follows an edit of the profile', () => {
    become(sales);
    expect(report('hi', {}, 'Closed').outcome.kind).toBe('error');
    write('force-app/profiles/Sales.profile-meta.xml', SALES.replace('<userLicense>', `${access('Closed')}<userLicense>`));
    org.reload();
    expect(value('hi', {}, 'Closed')).toBe('hi');
  });
});
