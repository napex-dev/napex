import { describe, expect, it } from 'vitest';
import { flagsOf, outcomes, projectFolder } from '../../test/project-folder.ts';

const XML = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const field = (name: string, body: string) => `<CustomField ${XML}><fullName>${name}</fullName><label>${name}</label>${body}</CustomField>`;
const object = `<CustomObject ${XML}><label>Gift</label><pluralLabel>Gifts</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel></CustomObject>`;
const PKG = 'pkg/objects/Gift__c';

const files = {
  [`${PKG}/Gift__c.object-meta.xml`]: object,
  [`${PKG}/fields/Note__c.field-meta.xml`]: field('Note__c', '<type>Text</type><length>10</length>'),
  [`${PKG}/fields/Shout__c.field-meta.xml`]: field('Shout__c', '<type>Text</type><formula>&quot;x&quot;</formula>'),
  [`${PKG}/fields/Code__c.field-meta.xml`]: field('Code__c', '<type>Text</type><length>10</length><required>true</required>'),
  'pkg/objects/Contact/fields/Tier__c.field-meta.xml': field('Tier__c', '<type>Text</type><length>10</length>'),
  'force-app/main/default/objects/Contact/fields/Own__c.field-meta.xml': field('Own__c', '<type>Text</type><length>10</length>'),
};

const run = (test: string) => {
  const dir = projectFolder({ ...files, 'force-app/main/default/classes/GiftTest.cls': `@IsTest class GiftTest { ${test} }` });
  return outcomes(dir, 'GiftTest', { flags: flagsOf(dir, '--source', 'acme=pkg') });
};

const standardUser = `User u = new User(Alias = 'su', Email = 'su@example.com', EmailEncodingKey = 'UTF-8', LastName = 'Su', LanguageLocaleKey = 'en_US', LocaleSidKey = 'en_US', TimeZoneSidKey = 'GMT', Username = 'su@napex.example.com', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id);`;

describe('the field permissions a package install grants', () => {
  it('gives every profile a row for each permissionable packaged field, edit where it is not calculated', async () => {
    expect(
      await run(`@IsTest static void t() {
        List<String> rows = new List<String>();
        for (FieldPermissions p : [SELECT Field, PermissionsRead, PermissionsEdit FROM FieldPermissions WHERE Parent.Profile.Name = 'Minimum Access - Salesforce' ORDER BY Field]) rows.add(p.Field + ' ' + p.PermissionsRead + ' ' + p.PermissionsEdit);
        System.assertEquals('Contact.acme__Tier__c true true, acme__Gift__c.acme__Note__c true true, acme__Gift__c.acme__Shout__c true false', String.join(rows, ', '));
        System.assertEquals(3, [SELECT Id FROM FieldPermissions WHERE Parent.Profile.Name = 'System Administrator'].size());
        System.assertEquals(0, [SELECT Id FROM FieldPermissions WHERE Parent.Profile.Name = 'Chatter Free User'].size());
      }`),
    ).toEqual(['Pass']);
  });

  it('takes the field from the profile whose row is updated', async () => {
    expect(
      await run(`@IsTest static void t() {
        ${standardUser}
        System.runAs(u) { System.assertEquals(true, Schema.sObjectType.Contact.fields.acme__Tier__c.isAccessible()); }
        FieldPermissions p = [SELECT Id FROM FieldPermissions WHERE Parent.Profile.Name = 'Standard User' AND Field = 'Contact.acme__Tier__c'];
        p.PermissionsRead = false;
        p.PermissionsEdit = false;
        update p;
        System.runAs(u) {
          System.assertEquals(false, Schema.sObjectType.Contact.fields.acme__Tier__c.isAccessible());
          System.assertEquals(true, Schema.sObjectType.Contact.fields.LastName.isAccessible());
        }
      }`),
    ).toEqual(['Pass']);
  });

  it('takes the field from the administrator in runAs once their row is updated', async () => {
    expect(
      await run(`@IsTest static void t() {
        for (FieldPermissions p : [SELECT Id FROM FieldPermissions WHERE Parent.Profile.Name = 'System Administrator' AND Field = 'Contact.acme__Tier__c']) {
          p.PermissionsRead = false;
          p.PermissionsEdit = false;
          update as system p;
        }
        System.runAs(new User(Id = UserInfo.getUserId())) {
          System.assertEquals(false, Schema.sObjectType.Contact.fields.acme__Tier__c.isAccessible());
          System.assertEquals(true, Schema.sObjectType.Contact.fields.Own__c.isAccessible());
        }
      }`),
    ).toEqual(['Pass']);
  });

  it('gives no access to a packaged field of an object the profile may not read', async () => {
    expect(
      await run(`@IsTest static void t() { ${standardUser} System.runAs(u) { System.assertEquals(false, Schema.sObjectType.acme__Gift__c.fields.acme__Note__c.isAccessible()); } }`),
    ).toEqual(['Pass']);
  });

  it('gives the System Administrator and the Analytics integration user object permissions on the package objects', async () => {
    expect(
      await run(`@IsTest static void t() {
        List<String> rows = new List<String>();
        for (ObjectPermissions o : [SELECT Parent.Profile.Name, PermissionsCreate FROM ObjectPermissions WHERE SobjectType = 'acme__Gift__c' ORDER BY PermissionsCreate]) rows.add(o.Parent.Profile.Name + ' ' + o.PermissionsCreate);
        System.assertEquals('Analytics Cloud Integration User false, System Administrator true', String.join(rows, ', '));
      }`),
    ).toEqual(['Pass']);
  });

  it('stops with a Gap at a field whose permissions the running context changed', async () => {
    const [only] = await run(`@IsTest static void t() {
      for (FieldPermissions p : [SELECT Id FROM FieldPermissions WHERE Parent.Profile.Name = 'System Administrator' AND Field = 'Contact.acme__Tier__c']) {
        p.PermissionsRead = false;
        p.PermissionsEdit = false;
        update as system p;
      }
      Schema.sObjectType.Contact.fields.acme__Tier__c.isAccessible();
    }`);
    expect(only).toContain('after they changed in the same transaction or runAs block');
  });

  it('stops with a Gap at a packaged auto number, whose grant no recording shows', async () => {
    const dir = projectFolder({
      ...files,
      ['pkg/objects/Contact/fields/Serial__c.field-meta.xml']: field('Serial__c', '<type>AutoNumber</type><displayFormat>{0}</displayFormat>'),
      'force-app/main/default/classes/GiftTest.cls': `@IsTest class GiftTest { @IsTest static void t() { ${standardUser} System.runAs(u) { Schema.sObjectType.Contact.fields.acme__Serial__c.isAccessible(); } } }`,
    });
    expect((await outcomes(dir, 'GiftTest', { flags: flagsOf(dir, '--source', 'acme=pkg') }))[0]).toContain('packaged auto number');
  });
});
