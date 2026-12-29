import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject, reachable } from '@napex/project';

function sfdx(files: Record<string, string> = {}, sourceApiVersion: string | null = '68.0') {
  const dir = mkdtempSync(join(tmpdir(), 'napex-open-'));
  const manifest = { packageDirectories: [{ path: 'force-app', default: true }], ...(sourceApiVersion ? { sourceApiVersion } : {}) };
  put(dir, 'sfdx-project.json', JSON.stringify(manifest));
  mkdirSync(join(dir, 'force-app'));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const field = (name: string, type: string, extra = '') => `<?xml version="1.0" encoding="UTF-8"?>
<CustomField xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>${name}</fullName><label>${name}</label><type>${type}</type>${extra}</CustomField>`;

const OBJECTS = 'force-app/main/default/objects';

describe('openProject', () => {
  it('finds sfdx-project.json from a subfolder and reads packageDirectories as the sources', () => {
    const dir = sfdx({ 'force-app/main/default/classes/FooTest.cls': '@IsTest class FooTest { @IsTest static void t() {} }' });
    const project = openProject(join(dir, 'force-app/main/default'));
    expect(project.base).toBe(dir);
    expect(reachable(project, 'FooTest').map((u) => u.name)).toEqual(['FooTest']);
  });

  it('reads a package directory written with backslashes as one written with slashes', () => {
    const dir = sfdx({
      'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'plugins\\Logger' }], sourceApiVersion: '68.0' }),
      'plugins/Logger/classes/FooTest.cls': '@IsTest class FooTest { @IsTest static void t() {} }',
    });
    const project = openProject(dir);
    expect(project.config.sources).toEqual([{ path: 'plugins/Logger' }]);
    expect(reachable(project, 'FooTest').map((u) => u.name)).toEqual(['FooTest']);
  });

  it('is a one-line error naming the folder when no sfdx-project.json is up the tree', () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-none-'));
    expect(() => openProject(dir)).toThrow(`no sfdx-project.json in ${dir} or any folder above it`);
  });

  it('has the standard fields with no source', () => {
    const project = openProject(sfdx());
    const account = project.schema!.sobject!('Account')!;
    expect(account.fields.map((f) => f.name)).toContain('Name');
    expect(project.apiVersion).toBe('68.0');
    expect(project.notes).toEqual([]);
  });

  it('adds the source fields to a standard object, and lets a source field win', () => {
    const dir = sfdx({
      [`${OBJECTS}/Account/fields/Tier__c.field-meta.xml`]: field('Tier__c', 'Text', '<length>10</length>'),
      [`${OBJECTS}/Account/fields/Name.field-meta.xml`]: field('Name', 'Text', '<length>7</length>'),
    });
    const account = openProject(dir).schema!.sobject!('Account')!;
    expect(account.fields.filter((f) => f.name === 'Name')).toHaveLength(1);
    expect(account.fields.find((f) => f.name === 'Name')!.length).toBe(7);
    expect(account.fields.map((f) => f.name)).toContain('Tier__c');
    expect(account.fields.map((f) => f.name)).toContain('Industry');
    expect(account.partial).toBeUndefined();
  });

  it('adds custom objects, record types and custom metadata records from source', () => {
    const dir = sfdx({
      [`${OBJECTS}/Widget__c/Widget__c.object-meta.xml`]: '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Widget</label></CustomObject>',
      [`${OBJECTS}/Widget__c/fields/Size__c.field-meta.xml`]: field('Size__c', 'Number', '<precision>5</precision><scale>0</scale>'),
      [`${OBJECTS}/Widget__c/recordTypes/Big.recordType-meta.xml`]: '<RecordType xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>Big</fullName><active>true</active><label>Big</label></RecordType>',
      'force-app/main/default/customMetadata/Setting.One.md-meta.xml': '<CustomMetadata xmlns="http://soap.sforce.com/2006/04/metadata"><label>One</label><values><field>Flag__c</field><value xsi:type="xsd:boolean" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">true</value></values></CustomMetadata>',
    });
    const { schema } = openProject(dir);
    const widget = schema!.sobject!('widget__c')!;
    expect(widget.fields.map((f) => f.name)).toContain('Size__c');
    expect(widget.recordTypes?.map((r) => r.developerName)).toEqual(['Big', 'Master']);
    expect(schema!.customMetadata!('Setting__mdt').map((r) => r.DeveloperName)).toEqual(['One']);
    expect(schema!.mayBeType('Widget__c')).toBe(true);
  });

  it('gives each custom metadata record of source an Id of its type\'s key prefix, the same on every open and different per record', () => {
    const mdt = (name: string) => `<CustomMetadata xmlns="http://soap.sforce.com/2006/04/metadata"><label>${name}</label></CustomMetadata>`;
    const files = {
      [`${OBJECTS}/Setting__mdt/Setting__mdt.object-meta.xml`]: '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Setting</label></CustomObject>',
      'force-app/main/default/customMetadata/Setting.One.md-meta.xml': mdt('One'),
      'force-app/main/default/customMetadata/Setting.Two.md-meta.xml': mdt('Two'),
    };
    const ids = (dir: string) => openProject(dir).schema.customMetadata!('Setting__mdt').map((r) => r.Id as string);
    const dir = sfdx(files);
    const first = ids(dir);
    const prefix = openProject(dir).schema.sobject!('Setting__mdt')!.keyPrefix!;
    expect(prefix).toMatch(/^m/);
    expect(first).toHaveLength(2);
    for (const id of first) expect(id).toMatch(new RegExp(`^${prefix}[A-Za-z0-9]{15}$`));
    expect(new Set(first).size).toBe(2);
    expect(ids(dir)).toEqual(first);
    expect(ids(sfdx(files))).toEqual(first);
  });

  it('uses the closest standard schema when the API version has none, and says so', () => {
    const project = openProject(sfdx({}, '45.0'));
    expect(project.apiVersion).toBe('68.0');
    expect(project.notes).toEqual(['no standard schema for API version 45.0: using the closest, 68.0']);
    expect(openProject(sfdx({}, null)).notes[0]).toMatch(/no sourceApiVersion/);
  });

  it('names a standard object the standard schema lacks', () => {
    const dir = sfdx({ [`${OBJECTS}/NoSuchStandardThing/fields/Tier__c.field-meta.xml`]: field('Tier__c', 'Text', '<length>10</length>') });
    const project = openProject(dir);
    expect(project.missingStandard).toEqual(['NoSuchStandardThing']);
    expect(project.schema!.sobject!('NoSuchStandardThing')!.partial).toBe(true);
  });

  it('writes nothing into the project', () => {
    const dir = sfdx({ 'force-app/main/default/classes/A.cls': 'public class A {}' });
    const list = () => readdirSync(dir, { recursive: true }).sort();
    const before = list();
    const project = openProject(dir);
    reachable(project, 'A');
    project.schema!.sobject!('Account');
    expect(list()).toEqual(before);
  });

  describe('platform methods', () => {
    it('knows the arguments the org lists for a method, in any letter case, and nothing of a method it lacks', () => {
      const { schema } = openProject(sfdx());
      expect(schema.platformMethod!('system.eventbus', 'PUBLISH')!.static).toContainEqual(['SObject', 'Object']);
      expect(schema.platformMethod!('System.EventBus', 'noSuchMethod')).toBeUndefined();
    });
  });

  describe('type names', () => {
    it('resolves a platform type with no org', () => {
      const { schema } = openProject(sfdx());
      expect(schema.mayBeType('Schema.SObjectField')).toBe(true);
      expect(schema.mayBeType('Messaging.SingleEmailMessage')).toBe(true);
    });

    it('resolves the standard and source SObjects and a source class, and refuses a name in none', () => {
      const dir = sfdx({
        [`${OBJECTS}/Widget__c/Widget__c.object-meta.xml`]: '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Widget</label></CustomObject>',
        'force-app/main/default/classes/Helper.cls': 'public class Helper {}',
      });
      const { schema } = openProject(dir);
      expect(schema.mayBeType('Account')).toBe(true);
      expect(schema.mayBeType('Widget__c')).toBe(true);
      expect(schema.mayBeType('Helper')).toBe(true);
      expect(schema.mayBeType('OrgOnlyClass')).toBe(false);
      expect(schema.mayBeType('Messaging.NoSuchThing')).toBe(false);
    });
  });
});

describe('--default-duplicate-rules', () => {
  const rules = (dir: string, flags = {}) => openProject(dir, flags).schema.sobject!('account')?.duplicateRules ?? [];
  const mine = (action: string) => `<?xml version="1.0" encoding="UTF-8"?>
<DuplicateRule xmlns="http://soap.sforce.com/2006/04/metadata"><actionOnInsert>${action}</actionOnInsert><actionOnUpdate>Allow</actionOnUpdate><alertText>mine</alertText><duplicateRuleMatchRules><matchRuleSObjectType>Account</matchRuleSObjectType><matchingRule>Mine</matchingRule></duplicateRuleMatchRules><isActive>true</isActive><masterLabel>x</masterLabel><operationsOnInsert>Alert</operationsOnInsert><sortOrder>1</sortOrder></DuplicateRule>`;

  it('loads no rule without the flag', () => {
    expect(rules(sfdx())).toEqual([]);
  });

  it('loads the rules and matching rules a new org starts with under the flag', () => {
    const o = openProject(sfdx(), { defaultDuplicateRules: true }).schema.sobject!('account')!;
    expect(o.duplicateRules?.map((r) => r.name)).toEqual(['Standard_Account_Duplicate_Rule']);
    expect(o.duplicateRules![0]).toMatchObject({ onInsert: 'Allow', alertText: 'Duplicate Alert' });
    expect(o.matchingRules?.map((m) => m.name)).toEqual(['Standard_Account_Match_Rule_v1_0']);
    for (const object of ['account', 'contact', 'lead']) {
      expect(openProject(sfdx(), { defaultDuplicateRules: true }).schema.sobject!(object)!.matchingRules![0]!.items).toEqual([]);
    }
    expect(o.fields.some((f) => f.name === 'Name')).toBe(true);
  });

  it('is replaced by a source rule of the same name', () => {
    const dir = sfdx({ 'force-app/main/default/duplicateRules/Account.Standard_Account_Duplicate_Rule.duplicateRule-meta.xml': mine('Block') });
    const found = rules(dir, { defaultDuplicateRules: true });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ onInsert: 'Block', alertText: 'mine' });
  });

  it('has a source matching rule of the same name replace the default one', () => {
    const rule = '<MatchingRules xmlns="http://soap.sforce.com/2006/04/metadata"><matchingRules><fullName>Standard_Account_Match_Rule_v1_0</fullName><label>mine</label><matchingRuleItems><blankValueBehavior>NullNotAllowed</blankValueBehavior><fieldName>Name</fieldName><matchingMethod>Exact</matchingMethod></matchingRuleItems><ruleStatus>Active</ruleStatus></matchingRules></MatchingRules>';
    const dir = sfdx({ 'force-app/main/default/matchingRules/Account.matchingRule-meta.xml': rule });
    const matching = openProject(dir, { defaultDuplicateRules: true }).schema.sobject!('account')!.matchingRules!;
    expect(matching).toHaveLength(1);
    expect(matching[0]!.items.map((i) => i.method)).toEqual(['Exact']);
  });
});
