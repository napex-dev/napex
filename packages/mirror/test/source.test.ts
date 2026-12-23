import { describe, expect, it } from 'vitest';
import { MirrorStore, TypeNames, parseXml, type MirrorIndex, type SObjectSchema } from '@napex/mirror';
import type { CustomMetadataRecord } from '@napex/plugin-api';
import { mirrorOf, put, type Files } from './source-folder.ts';

const tmp = (): Files => ({});

describe('a schema store', () => {
  const widget: SObjectSchema = { name: 'Widget__c', label: 'Widget', custom: true, fields: [{ name: 'Id', label: 'Id', type: 'id' }] };
  const users = [
    { Id: '0055g00000AAAAAAAA', Username: 'builder@example.com' },
    { Id: '0055g00000BBBBBBBB', Username: 'other@example.com' },
  ];
  const index = (more: Partial<MirrorIndex> = {}): MirrorIndex => ({
    from: { org: 'dev', apiVersion: '68.0' },
    builtAt: '',
    complete: false,
    objects: [{ name: 'Widget__c', custom: true }, { name: 'ns__Thing__c' }],
    customMetadata: ['Setting__mdt'],
    ...more,
  });
  const contents = {
    object: (name: string) => (name === 'Widget__c' ? widget : undefined),
    customMetadata: (type: string): CustomMetadataRecord[] => (type === 'Setting__mdt' ? [{ DeveloperName: 'Default', Limit__c: 5 }] : []),
    records: (sobject: string): CustomMetadataRecord[] | undefined => (sobject === 'User' ? users : undefined),
  };

  it('reads objects and custom metadata by any case, and by the name a package writes without its namespace', () => {
    const store = new MirrorStore(index(), contents);
    expect(store.objectName('widget__C')).toBe('Widget__c');
    expect(store.object('WIDGET__C')?.fields.map((f) => f.name)).toEqual(['Id']);
    expect(store.object('Nope__c')).toBeUndefined();
    expect(store.objectName('thing__c')).toBe('ns__Thing__c');
    expect(store.customMetadata('setting__mdt')).toEqual([{ DeveloperName: 'Default', Limit__c: 5 }]);
    expect(store.customMetadata('Other__mdt')).toEqual([]);
  });

  it('says what it lacks when the index lists an object its contents do not have', () => {
    expect(() => new MirrorStore(index(), contents).object('ns__Thing__c')).toThrow('lists ns__Thing__c but has no describe of it');
  });

  it('gives the user it was read as the running Id in the setup records', () => {
    const store = new MirrorStore(index({ records: ['User'], runningUser: '0055g00000AAAAAAAA' }), contents);
    expect(store.setupRecords('LOCAL').find((s) => s.sobject === 'User')!.rows.map((u) => u.Id)).toEqual(['LOCAL', '0055g00000BBBBBBBB']);
    expect(store.setupRecords().find((s) => s.sobject === 'User')!.rows.map((u) => u.Id)).toEqual(['0055g00000AAAAAAAA', '0055g00000BBBBBBBB']);
  });
});

describe('mirrorFromSource roll-ups', () => {
  it('reads a roll-up summary field as calculated, with its definition', () => {
    const root = tmp();
    const ns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
    put(root, 'force-app/main/default/objects/Parent__c/Parent__c.object-meta.xml', `<CustomObject ${ns}><label>Parent</label><pluralLabel>Parents</pluralLabel><nameField><label>Name</label><type>Text</type></nameField></CustomObject>`);
    put(root, 'force-app/main/default/objects/Parent__c/fields/Open__c.field-meta.xml', `<CustomField ${ns}>
    <fullName>Open__c</fullName><label>Open</label><summaryFilterItems><field>Child__c.Kind__c</field><operation>equals</operation><value>Open</value></summaryFilterItems>
    <summaryForeignKey>Child__c.Parent__c</summaryForeignKey><summaryOperation>count</summaryOperation><type>Summary</type>
</CustomField>`);
    const f = mirrorOf(root).objects.find((o) => o.name === 'Parent__c')!.fields.find((x) => x.name === 'Open__c')!;
    expect(f).toMatchObject({ calculated: true, rollup: { op: 'count', child: 'Child__c', field: 'Parent__c', filters: [{ field: 'Kind__c', operation: 'equals', value: 'Open' }] } });
    expect(f).not.toHaveProperty('createable');
  });
});

describe('mirrorFromSource', () => {
  const ns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
  function project() {
    const root = tmp();
    const objects = 'force-app/main/default/objects';
    put(root, `${objects}/Widget__c/Widget__c.object-meta.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<CustomObject ${ns}>
    <label>Widget</label>
    <pluralLabel>Widgets</pluralLabel>
    <nameField><label>Widget Number</label><type>AutoNumber</type></nameField>
    <sharingModel>ReadWrite</sharingModel>
</CustomObject>`);
    put(root, `${objects}/Widget__c/fields/Size__c.field-meta.xml`, `<CustomField ${ns}>
    <fullName>Size__c</fullName><label>Size</label><required>true</required><type>Picklist</type>
    <valueSet><restricted>true</restricted><valueSetDefinition><sorted>false</sorted>
        <value><fullName>S</fullName><default>true</default><label>Small</label></value>
        <value><fullName>M &amp; L</fullName><default>false</default><label>Medium &amp; large</label></value>
    </valueSetDefinition></valueSet>
</CustomField>`);
    put(root, `${objects}/Widget__c/fields/Colour__c.field-meta.xml`, `<CustomField ${ns}>
    <fullName>Colour__c</fullName><label>Colour</label><type>Picklist</type>
    <valueSet><valueSetName>Colours</valueSetName></valueSet>
</CustomField>`);
    put(root, `${objects}/Widget__c/fields/Active__c.field-meta.xml`, `<CustomField ${ns}>
    <fullName>Active__c</fullName><defaultValue>true</defaultValue><label>Active</label><type>Checkbox</type>
</CustomField>`);
    put(root, `${objects}/Widget__c/fields/Total__c.field-meta.xml`, `<CustomField ${ns}>
    <fullName>Total__c</fullName><formula>Price__c * 2</formula><formulaTreatBlanksAs>BlankAsBlank</formulaTreatBlanksAs><label>Total</label><precision>18</precision><scale>2</scale><type>Currency</type>
</CustomField>`);
    put(root, `${objects}/Widget__c/recordTypes/Big.recordType-meta.xml`, `<RecordType ${ns}><fullName>Big</fullName><active>true</active><label>Big widget</label></RecordType>`);
    // A second package folder adds a field to the same object, and one to a standard object.
    put(root, 'force-app/other/objects/Widget__c/fields/Account__c.field-meta.xml', `<CustomField ${ns}>
    <fullName>Account__c</fullName><label>Account</label><referenceTo>Account</referenceTo><relationshipName>Widgets</relationshipName><type>MasterDetail</type>
</CustomField>`);
    put(root, 'force-app/other/objects/Account/fields/Tier__c.field-meta.xml', `<CustomField ${ns}>
    <fullName>Tier__c</fullName><label>Tier</label><length>20</length><type>Text</type><externalId>true</externalId>
</CustomField>`);
    put(root, 'force-app/other/globalValueSets/Colours.globalValueSet-meta.xml', `<GlobalValueSet ${ns}>
    <customValue><fullName>Red</fullName><default>false</default><label>Red</label></customValue>
    <customValue><fullName>Teal</fullName><default>false</default><isActive>false</isActive><label>Teal</label></customValue>
    <masterLabel>Colours</masterLabel><sorted>false</sorted>
</GlobalValueSet>`);
    put(root, `${objects}/Setting__mdt/fields/Limit__c.field-meta.xml`, `<CustomField ${ns}><fullName>Limit__c</fullName><label>Limit</label><precision>3</precision><scale>0</scale><type>Number</type></CustomField>`);
    put(root, 'force-app/main/default/customMetadata/Setting.Default.md-meta.xml', `<?xml version="1.0" encoding="UTF-8"?>
<CustomMetadata ${ns} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
    <label>Default setting</label>
    <protected>false</protected>
    <values><field>Limit__c</field><value xsi:type="xsd:double">5.0</value></values>
    <values><field>On__c</field><value xsi:type="xsd:boolean">true</value></values>
    <values><field>Note__c</field><value xsi:nil="true"/></values>
    <values><field>Class__c</field><value xsi:type="xsd:string">Handler</value></values>
</CustomMetadata>`);
    put(root, 'node_modules/pkg/objects/Ignored__c/fields/X__c.field-meta.xml', '<CustomField/>');
    put(root, `${objects}/Guard__c/Guard__c.object-meta.xml`, `<CustomObject ${ns}><customSettingsType>Hierarchy</customSettingsType><label>Guard</label></CustomObject>`);
    put(root, `${objects}/Codes__c/Codes__c.object-meta.xml`, `<CustomObject ${ns}><customSettingsType>List</customSettingsType><label>Codes</label></CustomObject>`);
    put(root, `${objects}/Activity/fields/Via_Bot__c.field-meta.xml`, `<CustomField ${ns}><fullName>Via_Bot__c</fullName><defaultValue>false</defaultValue><label>Via bot</label><type>Checkbox</type></CustomField>`);
    return root;
  }

  it('builds custom objects with their system fields, and merges package folders', () => {
    const m = mirrorOf(project());
    expect(m.complete).toBe(false);
    expect(m.objects.map((o) => o.name).sort()).toEqual(['Account', 'Codes__c', 'Event', 'Guard__c', 'LookedUpFromActivity', 'Setting__mdt', 'Task', 'Widget__c']);
    const w = m.objects.find((o) => o.name === 'Widget__c')!;
    expect(w).toMatchObject({ label: 'Widget', labelPlural: 'Widgets', custom: true });
    expect(w).not.toHaveProperty('partial');
    expect(w.fields.map((f) => f.name)).toEqual([
      'Account__c', 'Active__c', 'Colour__c', 'CreatedById', 'CreatedDate', 'Id', 'IsDeleted',
      'LastModifiedById', 'LastModifiedDate', 'Name', 'OwnerId', 'RecordTypeId', 'Size__c', 'SystemModstamp', 'Total__c',
    ]);
    // Source never knows the platform's child relationships (ContentDocumentLinks, Histories...).
    expect(w.partialChildren).toBe(true);
    expect(w.fields.find((f) => f.name === 'RecordTypeId')).toEqual({
      name: 'RecordTypeId', label: 'Record Type ID', type: 'reference', nillable: true, createable: true, updateable: true, referenceTo: ['RecordType'], relationshipName: 'RecordType',
    });
    const field = (n: string) => w.fields.find((f) => f.name === n)!;
    expect(field('Name')).toMatchObject({ label: 'Widget Number', autoNumber: true, defaultedOnCreate: true });
    expect(field('Name')).not.toHaveProperty('createable');
    expect(field('Size__c')).toEqual({
      // The value flagged default is what a record created without one gets.
      name: 'Size__c', label: 'Size', type: 'picklist', length: 255, createable: true, updateable: true, custom: true, restrictedPicklist: true, defaultedOnCreate: true, fromSource: true,
      picklist: [{ value: 'S', label: 'Small', active: true, default: true }, { value: 'M & L', label: 'Medium & large', active: true }],
    });
    expect(field('Colour__c').picklist).toEqual([{ value: 'Red', label: 'Red', active: true }, { value: 'Teal', label: 'Teal' }]);
    expect(field('Active__c')).toMatchObject({ type: 'boolean', defaultValue: true, defaultedOnCreate: true });
    expect(field('Active__c')).not.toHaveProperty('nillable');
    expect(field('Total__c')).toMatchObject({ type: 'currency', calculated: true, formula: 'Price__c * 2', formulaTreatBlanksAs: 'BlankAsBlank', precision: 18, scale: 2, nillable: true });
    expect(field('Total__c')).not.toHaveProperty('createable');
    expect(field('Account__c')).toMatchObject({ type: 'reference', referenceTo: ['Account'], relationshipName: 'Account__r', cascadeDelete: true, createable: true });
    expect(field('Account__c')).not.toHaveProperty('nillable');
    expect(field('Account__c')).not.toHaveProperty('updateable');
    expect(w.recordTypes).toEqual([{ developerName: 'Big', name: 'Big widget', active: true }]);
    // <relationshipName> names the parent's child relationship.
    expect(m.objects.find((o) => o.name === 'Account')!.childRelationships).toEqual([
      { childSObject: 'Widget__c', field: 'Account__c', relationshipName: 'Widgets__r', cascadeDelete: true },
    ]);
  });

  it('marks a standard object partial, with only Id and its declared fields', () => {
    const a = mirrorOf(project()).objects.find((o) => o.name === 'Account')!;
    expect(a.partial).toBe(true);
    expect(a.fields.map((f) => f.name)).toEqual(['Id', 'Tier__c']);
    expect(a.fields[1]).toMatchObject({ type: 'string', length: 20, externalId: true, idLookup: true });
  });

  it('gives a custom setting, list or hierarchy, SetupOwnerId, and no custom setting OwnerId', () => {
    const m = mirrorOf(project());
    const names = (n: string) => m.objects.find((o) => o.name === n)!.fields.map((f) => f.name);
    expect(names('Guard__c')).toContain('SetupOwnerId');
    expect(names('Guard__c')).not.toContain('OwnerId');
    expect(names('Codes__c')).not.toContain('OwnerId');
    // The org describes a list setting with SetupOwnerId as well.
    expect(names('Codes__c')).toContain('SetupOwnerId');
    expect(m.objects.find((o) => o.name === 'Guard__c')!.fields.find((f) => f.name === 'SetupOwnerId')).toMatchObject({
      type: 'reference', referenceTo: ['Organization', 'Profile', 'User'], relationshipName: 'SetupOwner', createable: true, updateable: true,
    });
  });

  it('gives Task and Event the fields of Activity', () => {
    const m = mirrorOf(project());
    for (const n of ['Task', 'Event']) {
      const o = m.objects.find((x) => x.name === n)!;
      expect(o.partial).toBe(true);
      expect(o.fields.map((f) => f.name)).toEqual(['Id', 'Via_Bot__c']);
      expect(o.fields.find((f) => f.name === 'Via_Bot__c')).toMatchObject({ type: 'boolean', custom: true });
    }
    // Activity itself is no SObject type: its fields now live on Task and Event only.
    expect(m.objects.some((x) => x.name === 'Activity')).toBe(false);
  });

  it('reads custom metadata records with typed values', () => {
    const m = mirrorOf(project());
    expect(m.customMetadata.get('Setting__mdt')).toEqual([
      { DeveloperName: 'Default', MasterLabel: 'Default setting', Label: 'Default setting', QualifiedApiName: 'Default', Limit__c: 5, On__c: true, Note__c: null, Class__c: 'Handler' },
    ]);
    expect(m.objects.find((o) => o.name === 'Setting__mdt')!.fields.map((f) => f.name)).toContain('DeveloperName');
  });
});

describe('TypeNames', () => {
  const names = new TypeNames(
    ['Account', 'ns__Thing__c'],
    { platform: { System: ['String', 'Exception'], Messaging: ['SingleEmailMessage'], Schema: ['SObjectType'], Flow: ['Interview'] }, classes: ['Invoices', 'Nebula.Logger'] },
    true,
  );

  it('knows bare names of platform types in any namespace, SObjects and org classes, by any case', () => {
    for (const n of ['String', 'singleemailmessage', 'ACCOUNT', 'ns__Thing__c', 'invoices']) expect(names.mayExist(n), n).toBe(true);
    expect(names.mayExist('Foo')).toBe(false);
    // A namespaced class may be written bare inside its namespace, which may be the org's own.
    expect(names.mayExist('Logger')).toBe(true);
  });

  it('checks the type after a platform or package namespace', () => {
    for (const n of ['System.String', 'Messaging.SingleEmailMessage', 'Schema.Account', 'Schema.SObjectType', 'Nebula.Logger']) expect(names.mayExist(n), n).toBe(true);
    for (const n of ['System.Foo', 'Messaging.String', 'Schema.Nope__c', 'Nebula.Nope', 'Nope.Thing']) expect(names.mayExist(n), n).toBe(false);
  });

  it('does not judge inner types it has no list of', () => {
    for (const n of ['Flow.Interview.My_Flow', 'Invoices.Line', 'Nebula.Logger.Level', 'String.Whatever']) expect(names.mayExist(n), n).toBe(true);
  });

  it('knows the marker interfaces the completions leave out', () => {
    expect(names.mayExist('Database.Stateful')).toBe(true);
    expect(names.mayExist('database.allowscallouts')).toBe(true);
  });

  it('judges nothing when the lists are not whole', () => {
    expect(new TypeNames([], undefined, false).mayExist('Foo')).toBe(true);
  });
});

describe('parseXml', () => {
  it('reads elements, attributes, entities, CDATA and skips comments', () => {
    const root = parseXml(`<?xml version="1.0"?>
<!-- note -->
<a x="1 &amp; 2"><b>T&lt;&#233;&#x41;</b><c/><d><![CDATA[<raw>]]></d></a>`);
    expect(root.name).toBe('a');
    expect(root.attrs).toEqual({ x: '1 & 2' });
    expect(root.children.map((c) => [c.name, c.text])).toEqual([['b', 'T<éA'], ['c', ''], ['d', '<raw>']]);
  });

  it('rejects mismatched tags', () => {
    expect(() => parseXml('<a><b></a>', 'f.xml')).toThrow('f.xml: </a> closes <b>');
    expect(() => parseXml('<a><b>', 'f.xml')).toThrow('f.xml: <b> is not closed');
  });
});
