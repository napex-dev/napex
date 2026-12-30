import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flagsOf, outcomes, projectFolder } from '../../test/project-folder.ts';

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

function run(files: Record<string, string>, cls: string, sources: { folder: string; namespace?: string }[] = [], extra: string[] = [], seed?: string) {
  const dir = projectFolder(files);
  const flags = sources.flatMap((s) => ['--source', `${s.namespace ?? ''}=${join(dir, s.folder)}`]);
  return outcomes(dir, cls, { flags: flagsOf(dir, ...flags, ...extra), seedDir: seed && join(dir, seed) });
}

const object = (extra = '') => `<CustomObject ${NS}><label>Thing</label><pluralLabel>Things</pluralLabel><nameField><label>Name</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus>${extra}</CustomObject>`;
const text = (name: string, extra = '') => `<CustomField ${NS}><fullName>${name}</fullName><label>${name}</label><type>Text</type><length>20</length>${extra}</CustomField>`;
const recordType = (name: string) => `<RecordType ${NS}><fullName>${name}</fullName><active>true</active><label>${name}</label></RecordType>`;
const test = (cls: string, body: string) => `@IsTest class ${cls} { @IsTest static void t() { ${body} } }`;
const APP = 'force-app/main/default';

describe('record types of source', () => {
  it('have an Id, from the folder that holds the object or a later source folder', async () => {
    const body = `Map<String, Schema.RecordTypeInfo> byName = Schema.SObjectType.Thing__c.getRecordTypeInfosByDeveloperName();
      System.assertNotEquals(null, byName.get('Gold_Row').getRecordTypeId());
      System.assertNotEquals(null, byName.get('Other').getRecordTypeId());
      System.assertNotEquals(byName.get('Gold_Row').getRecordTypeId(), byName.get('Other').getRecordTypeId());
      insert new Thing__c(Name = 'a', RecordTypeId = byName.get('Other').getRecordTypeId());
      System.assertEquals('Other', Schema.SObjectType.Thing__c.getRecordTypeInfosById().get([SELECT RecordTypeId FROM Thing__c].RecordTypeId).getDeveloperName());`;
    const outcome = await run(
      {
        [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object(),
        [`${APP}/objects/Thing__c/recordTypes/Gold_Row.recordType-meta.xml`]: recordType('Gold_Row'),
        'later/objects/Thing__c/recordTypes/Other.recordType-meta.xml': recordType('Other'),
        [`${APP}/classes/RtTest.cls`]: test('RtTest', body),
      },
      'RtTest',
      [{ folder: 'later' }],
    );
    expect(outcome).toEqual(['Pass']);
  });
});

describe('record types in formulas and queries', () => {
  it('a validation rule on RecordType.DeveloperName sees the record type a record has', async () => {
    const rule = `<ValidationRule ${NS}><fullName>Core_only</fullName><active>true</active><errorConditionFormula>AND(RecordType.DeveloperName &lt;&gt; 'Core', Name = 'special')</errorConditionFormula><errorMessage>Core only</errorMessage></ValidationRule>`;
    const body = `Id core = Schema.SObjectType.Thing__c.getRecordTypeInfosByDeveloperName().get('Core').getRecordTypeId();
      Id other = Schema.SObjectType.Thing__c.getRecordTypeInfosByDeveloperName().get('Other').getRecordTypeId();
      insert new Thing__c(Name = 'special', RecordTypeId = core);
      System.assertEquals(core, [SELECT Id FROM RecordType WHERE SobjectType = 'Thing__c' AND DeveloperName = 'Core'].Id);
      try { insert new Thing__c(Name = 'special', RecordTypeId = other); System.assert(false, 'refused'); } catch (DmlException e) { System.assert(e.getMessage().contains('Core only'), e.getMessage()); }`;
    const outcome = await run({
      [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object(),
      [`${APP}/objects/Thing__c/recordTypes/Core.recordType-meta.xml`]: recordType('Core'),
      [`${APP}/objects/Thing__c/recordTypes/Other.recordType-meta.xml`]: recordType('Other'),
      [`${APP}/objects/Thing__c/validationRules/Core_only.validationRule-meta.xml`]: rule,
      [`${APP}/classes/RtRuleTest.cls`]: test('RtRuleTest', body),
    }, 'RtRuleTest');
    expect(outcome).toEqual(['Pass']);
  });
});

describe('field history and sharing of source', () => {
  it('makes Thing__History when the tracked field is in a later source folder than the object', async () => {
    const outcome = await run(
      {
        [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object(),
        [`${APP}/objects/Thing__c/fields/A__c.field-meta.xml`]: text('A__c'),
        'later/objects/Thing__c/fields/B__c.field-meta.xml': text('B__c', '<trackHistory>true</trackHistory>'),
        [`${APP}/classes/HistTest.cls`]: test('HistTest', 'List<Thing__History> none = new List<Thing__History>(); System.assertEquals(0, [SELECT Id FROM Thing__History].size());'),
      },
      'HistTest',
      [{ folder: 'later' }],
    );
    expect(outcome).toEqual(['Pass']);
  });

  it('makes Thing__Share when only the external sharing model is private', async () => {
    const outcome = await run(
      {
        [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object('<sharingModel>ReadWrite</sharingModel><externalSharingModel>Private</externalSharingModel>'),
        [`${APP}/classes/ShareTest.cls`]: test('ShareTest', 'System.assertEquals(0, [SELECT Id FROM Thing__Share].size());'),
      },
      'ShareTest',
    );
    expect(outcome).toEqual(['Pass']);
  });

  it('makes Thing__Share when the sharing model is in a later source folder than the fields', async () => {
    const outcome = await run(
      {
        [`${APP}/objects/Thing__c/fields/A__c.field-meta.xml`]: text('A__c'),
        'later/objects/Thing__c/Thing__c.object-meta.xml': object('<sharingModel>Private</sharingModel>'),
        [`${APP}/classes/ShareTest.cls`]: test('ShareTest', 'System.assertEquals(0, [SELECT Id FROM Thing__Share].size());'),
      },
      'ShareTest',
      [{ folder: 'later' }],
    );
    expect(outcome).toEqual(['Pass']);
  });
});

describe('child relationships the org gives a custom object', () => {
  const kids = `insert new Thing__c(Name = 'a'); List<Thing__c> rows = [SELECT Id, (SELECT Id FROM Tasks), (SELECT Id FROM Events), (SELECT Id FROM ActivityHistories), (SELECT Id FROM OpenActivities), (SELECT Id FROM ContentDocumentLinks) FROM Thing__c];
      System.assertEquals(0, rows[0].Tasks.size()); System.assertEquals(null, rows[0].getSObjects('Events')); System.assertEquals(0, rows[0].Events.size());`;

  it('has Tasks, Events, ActivityHistories and OpenActivities when activities are enabled', async () => {
    const outcome = await run({ [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object('<enableActivities>true</enableActivities>'), [`${APP}/classes/KidsTest.cls`]: test('KidsTest', kids) }, 'KidsTest');
    expect(outcome).toEqual(['Pass']);
  });

  it('has the file relationships on every custom object', async () => {
    const outcome = await run({ [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object(), [`${APP}/classes/FilesTest.cls`]: test('FilesTest', `insert new Thing__c(Name = 'a'); System.assertEquals(1, [SELECT Id, (SELECT Id FROM ContentDocumentLinks) FROM Thing__c].size());`) }, 'FilesTest');
    expect(outcome).toEqual(['Pass']);
  });
});

describe('org-wide email addresses and email templates, which no source holds', () => {
  it('seeded rows are visible to a test without SeeAllData, as in an org', async () => {
    const outcome = await run(
      {
        'seed/OrgWideEmailAddress.csv': 'Address,DisplayName\nsender@example.com,Sender\n',
        [`${APP}/classes/SenderTest.cls`]: test('SenderTest', `System.assertEquals('Sender', [SELECT DisplayName FROM OrgWideEmailAddress WHERE Address = 'sender@example.com'].DisplayName);`),
      },
      'SenderTest',
      [],
      [],
      'seed',
    );
    expect(outcome).toEqual(['Pass']);
  });
});

describe('notification types, which no source holds', () => {
  it('seeded rows are visible to a test without SeeAllData, as in an org', async () => {
    const outcome = await run(
      {
        'seed/CustomNotificationType.csv': 'DeveloperName,MasterLabel,CustomNotifTypeName\nNote,Note,Note\n',
        [`${APP}/classes/NoteTest.cls`]: test('NoteTest', `System.assertEquals(1, [SELECT Id FROM CustomNotificationType WHERE DeveloperName = 'Note'].size());`),
      },
      'NoteTest',
      [],
      [],
      'seed',
    );
    expect(outcome).toEqual(['Pass']);
  });
});

describe('a required picklist with a default value', () => {
  const picklist = (valueSet: string) => `<CustomField ${NS}><fullName>Status__c</fullName><label>Status</label><required>true</required><type>Picklist</type><valueSet>${valueSet}</valueSet></CustomField>`;
  const values = '<valueSetDefinition><sorted>false</sorted><value><fullName>Open</fullName><default>true</default><label>Open</label></value><value><fullName>Closed</fullName><default>false</default><label>Closed</label></value></valueSetDefinition>';
  const insert = test('DefaultTest', `insert new Thing__c(Name = 'a'); System.assertEquals('Open', [SELECT Status__c FROM Thing__c].Status__c);`);

  it('is filled in on insert, not missing, from its own values', async () => {
    const outcome = await run({ [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object(), [`${APP}/objects/Thing__c/fields/Status__c.field-meta.xml`]: picklist(values), [`${APP}/classes/DefaultTest.cls`]: insert }, 'DefaultTest');
    expect(outcome).toEqual(['Pass']);
  });

  it('is filled in on insert from a global value set', async () => {
    const outcome = await run(
      {
        [`${APP}/objects/Thing__c/Thing__c.object-meta.xml`]: object(),
        [`${APP}/objects/Thing__c/fields/Status__c.field-meta.xml`]: picklist('<valueSetName>Statuses</valueSetName>'),
        [`${APP}/globalValueSets/Statuses.globalValueSet-meta.xml`]: `<GlobalValueSet ${NS}><customValue><fullName>Open</fullName><default>true</default><label>Open</label></customValue><customValue><fullName>Closed</fullName><default>false</default><label>Closed</label></customValue><masterLabel>Statuses</masterLabel><sorted>false</sorted></GlobalValueSet>`,
        [`${APP}/classes/DefaultTest.cls`]: insert,
      },
      'DefaultTest',
    );
    expect(outcome).toEqual(['Pass']);
  });
});

describe('a roll-up whose filter holds a date', () => {
  const parent = (filterValue: string) => ({
    [`${APP}/objects/Parent__c/Parent__c.object-meta.xml`]: object(),
    [`${APP}/objects/Child__c/Child__c.object-meta.xml`]: object(),
    [`${APP}/objects/Child__c/fields/Parent__c.field-meta.xml`]: `<CustomField ${NS}><fullName>Parent__c</fullName><label>Parent</label><referenceTo>Parent__c</referenceTo><relationshipName>Children</relationshipName><relationshipLabel>Children</relationshipLabel><type>MasterDetail</type></CustomField>`,
    [`${APP}/objects/Child__c/fields/Day__c.field-meta.xml`]: `<CustomField ${NS}><fullName>Day__c</fullName><label>Day</label><type>Date</type></CustomField>`,
    [`${APP}/objects/Parent__c/fields/Recent__c.field-meta.xml`]: `<CustomField ${NS}><fullName>Recent__c</fullName><label>Recent</label><summaryFilterItems><field>Child__c.Day__c</field><operation>greaterThan</operation><value>${filterValue}</value></summaryFilterItems><summaryForeignKey>Child__c.Parent__c</summaryForeignKey><summaryOperation>count</summaryOperation><type>Summary</type></CustomField>`,
    [`${APP}/classes/RollupTest.cls`]: test('RollupTest', `Parent__c p = new Parent__c(Name = 'p'); insert p;
      insert new List<Child__c>{ new Child__c(Parent__c = p.Id, Name = 'a', Day__c = Date.newInstance(2021, 12, 30)), new Child__c(Parent__c = p.Id, Name = 'b', Day__c = Date.newInstance(2022, 1, 1)) };
      System.assertEquals(1, [SELECT Recent__c FROM Parent__c].Recent__c);`),
  });

  it('reads the date as the US locale writes it in source, 12/31/2021', async () => {
    expect(await run(parent('12/31/2021'), 'RollupTest')).toEqual(['Pass']);
  });

  it('still reads it as ISO or as day-month-year', async () => {
    expect(await run(parent('2021-12-31'), 'RollupTest')).toEqual(['Pass']);
    expect(await run(parent('31-12-2021'), 'RollupTest')).toEqual(['Pass']);
  });
});

describe('middle names, which an org turns on and source cannot say', () => {
  const classes = { [`${APP}/classes/NameTest.cls`]: test('NameTest', `Contact c = new Contact(FirstName = 'Jette', MiddleName = 'Holk', LastName = 'Rasmussen'); insert c; System.assertEquals('Holk', [SELECT MiddleName FROM Contact].MiddleName);`) };

  it('are not a field of a new org, so MiddleName is missing by default', async () => {
    expect((await run(classes, 'NameTest'))[0]).toMatch(/MiddleName/);
  });

  it('are a field of Contact, Lead and User with --middle-names', async () => {
    expect(await run(classes, 'NameTest', [], ['--middle-names'])).toEqual(['Pass']);
  });

  const contact = (body: string) => ({ [`${APP}/classes/NameTest.cls`]: test('NameTest', `insert new Contact(FirstName = 'Jette', MiddleName = 'Holk', Suffix = 'Jr.', LastName = 'Rasmussen'); ${body}`) });
  const both = ['--middle-names', '--name-suffixes'];

  it('are part of the Name of a Contact, with the suffix --name-suffixes adds', async () => {
    expect(await run(contact(`System.assertEquals('Jette Holk Rasmussen Jr.', [SELECT Name FROM Contact].Name);`), 'NameTest', [], both)).toEqual(['Pass']);
  });

  it('are a gap where a query filters or groups by that Name, which no recording explains', async () => {
    expect((await run(contact(`System.debug([SELECT Id FROM Contact WHERE Name = 'Jette Holk Rasmussen Jr.']);`), 'NameTest', [], both))[0]).toMatch(/filtering on the Name of a Contact with a MiddleName/);
    expect((await run(contact(`System.debug([SELECT Name, COUNT(Id) n FROM Contact GROUP BY Name]);`), 'NameTest', [], both))[0]).toMatch(/grouping by the Name of a Contact with a MiddleName/);
  });
});

describe('a namespaced library', () => {
  const limit = (name: string) => `<CustomField ${NS}><fullName>${name}</fullName><label>Limit</label><type>Number</type><precision>5</precision><scale>0</scale></CustomField>`;

  it('is one object with the org retrieve of its metadata, which names things with the namespace, and its own code names them bare', async () => {
    const outcome = await run(
      {
        'lib/objects/Setting__mdt/Setting__mdt.object-meta.xml': object(),
        'lib/objects/Setting__mdt/fields/Limit__c.field-meta.xml': limit('Limit__c'),
        'org/objects/lib__Setting__mdt/fields/lib__Limit__c.field-meta.xml': limit('lib__Limit__c'),
        'org/customMetadata/lib__Setting.All.md-meta.xml': `<CustomMetadata ${NS} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><label>All</label><protected>false</protected><values><field>lib__Limit__c</field><value xsi:type="xsd:double" xmlns:xsd="http://www.w3.org/2001/XMLSchema">7</value></values></CustomMetadata>`,
        'lib/classes/Settings.cls': `public class Settings { public static Decimal limitOf(Setting__mdt s, SObjectField f) { return (Decimal) s.get(f); } }`,
        'lib/classes/SettingsTest.cls': test('SettingsTest', `Setting__mdt made = new Setting__mdt(Limit__c = 5);
          System.assertEquals(5, Settings.limitOf(made, Setting__mdt.Limit__c));
          System.assertEquals(7, Settings.limitOf(Setting__mdt.getInstance('All'), Setting__mdt.Limit__c));`),
      },
      'SettingsTest',
      [{ folder: 'org' }, { folder: 'lib', namespace: 'lib' }],
    );
    expect(outcome).toEqual(['Pass']);
  });
});
