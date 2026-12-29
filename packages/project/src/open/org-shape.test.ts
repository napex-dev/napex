import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-shape-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const OBJECTS = 'force-app/main/default/objects';
const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const object = (extra = '') => `<CustomObject ${NS}><label>X</label>${extra}</CustomObject>`;
const objectFile = (name: string, extra = '') => ({ [`${OBJECTS}/${name}/${name}.object-meta.xml`]: object(extra) });

const KINDS = {
  ...objectFile('Thing__c'),
  ...objectFile('Other__c'),
  ...objectFile('Hier__c', '<customSettingsType>Hierarchy</customSettingsType>'),
  ...objectFile('List__c', '<customSettingsType>List</customSettingsType>'),
  ...objectFile('Fired__e', '<deploymentStatus>Deployed</deploymentStatus><eventType>StandardVolume</eventType>'),
  ...objectFile('Config__mdt'),
  ...objectFile('Archive__b'),
  ...objectFile('nspace__Packaged__c'),
};
const NAMES = ['Thing__c', 'Other__c', 'Hier__c', 'List__c', 'Fired__e', 'Config__mdt', 'Archive__b', 'nspace__Packaged__c'];

describe('key prefixes of objects only source has', () => {
  it('gives every source-only object a key prefix, found again by the prefix', () => {
    const { schema } = openProject(sfdx(KINDS));
    for (const name of NAMES) {
      const prefix = schema.sobject!(name)!.keyPrefix;
      expect(prefix, name).toMatch(/^[a-z0-9]{3}$/i);
      expect(schema.sobjectByKeyPrefix!(prefix!)!.name).toBe(name);
    }
  });

  it('never repeats a prefix, nor takes one of the standard schema', () => {
    const { schema } = openProject(sfdx(KINDS));
    const standard = (schema.sobjectNames!() as string[]).filter((n) => !NAMES.includes(n)).map((n) => schema.sobject!(n)?.keyPrefix);
    const own = NAMES.map((n) => schema.sobject!(n)!.keyPrefix!);
    expect(new Set(own).size).toBe(own.length);
    for (const p of own) expect(standard).not.toContain(p);
  });

  it('is the same in every run, and does not depend on what else the project has', () => {
    const one = openProject(sfdx(KINDS)).schema;
    const two = openProject(sfdx(KINDS)).schema;
    for (const name of NAMES) expect(two.sobject!(name)!.keyPrefix).toBe(one.sobject!(name)!.keyPrefix);
    const alone = openProject(sfdx(objectFile('Thing__c'))).schema;
    expect(alone.sobject!('Thing__c')!.keyPrefix).toBe(one.sobject!('Thing__c')!.keyPrefix);
  });

  it('gives events an e0 prefix and custom metadata types an m prefix, as an org does', () => {
    const { schema } = openProject(sfdx(KINDS));
    expect(schema.sobject!('Fired__e')!.keyPrefix).toMatch(/^e0/);
    expect(schema.sobject!('Config__mdt')!.keyPrefix).toMatch(/^m/);
  });

  it('leaves a standard object its own prefix', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Account') }));
    expect(schema.sobject!('Account')!.keyPrefix).toBe('001');
  });
});

describe('the Master record type', () => {
  it('is on standard objects that have record types, and on custom objects', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c') }));
    for (const name of ['Account', 'Contact', 'Task', 'Thing__c']) {
      expect(schema.sobject!(name)!.recordTypes, name).toEqual([expect.objectContaining({ developerName: 'Master', master: true, default: true })]);
    }
  });

  it('is on every standard object the standard schema says supports record types, not a list of a few', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c') }));
    for (const name of ['Case', 'Asset', 'Campaign', 'Contract', 'WorkOrder', 'Individual', 'AccountBrand']) {
      expect(schema.sobject!(name)!.recordTypes, name).toEqual([expect.objectContaining({ developerName: 'Master', master: true })]);
    }
  });

  it('keeps the Master record type of a variant\'s own record types on Account', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c') }), { settings: { personAccounts: true } });
    expect(schema.sobject!('Account')!.recordTypes!.map((t) => t.developerName)).toEqual(['Business_Account', 'PersonAccount', 'Master']);
  });

  it('leaves a standard object without record types an empty list', () => {
    const { schema } = openProject(sfdx(KINDS));
    for (const name of ['User', 'Group']) expect(schema.sobject!(name)!.recordTypes, name).toEqual([]);
  });

  it('says nothing about the record types of events, custom metadata types, big objects and standard objects only source has', () => {
    const { schema } = openProject(sfdx({ ...KINDS, ...objectFile('NotInStandard') }));
    for (const name of ['Fired__e', 'Config__mdt', 'Archive__b', 'NotInStandard']) expect(schema.sobject!(name)!.recordTypes, name).toBeUndefined();
  });

  it('comes after the record types of source, and is not the default then', () => {
    const dir = sfdx({
      ...objectFile('Thing__c'),
      [`${OBJECTS}/Thing__c/recordTypes/Big.recordType-meta.xml`]: `<RecordType ${NS}><fullName>Big</fullName><active>true</active><label>Big</label></RecordType>`,
    });
    const types = openProject(dir).schema.sobject!('Thing__c')!.recordTypes!;
    expect(types.map((t) => t.developerName)).toEqual(['Big', 'Master']);
    expect(types[1]!.default).toBeUndefined();
  });
});

describe('polymorphic lookups that depend on the org', () => {
  const targets = (schema: ReturnType<typeof openProject>['schema'], object: string, field: string) => schema.sobject!(object)!.fields.find((f) => f.name === field)!.referenceTo!;

  it('lets a task and an event point to a custom object with activities enabled, and to no other', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c', '<enableActivities>true</enableActivities>'), ...objectFile('Other__c') }));
    for (const name of ['Task', 'Event']) {
      expect(targets(schema, name, 'WhatId')).toContain('Account');
      expect(targets(schema, name, 'WhatId')).toContain('Thing__c');
      expect(targets(schema, name, 'WhatId')).not.toContain('Other__c');
    }
  });

  it('gives an object with activities enabled the fields activities add', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c', '<enableActivities>true</enableActivities>'), ...objectFile('Other__c') }));
    expect(schema.sobject!('Thing__c')!.fields.map((f) => f.name)).toContain('LastActivityDate');
    expect(schema.sobject!('Other__c')!.fields.map((f) => f.name)).not.toContain('LastActivityDate');
  });

  it('lets files, notes and attachments be put on any custom object', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c'), ...objectFile('Fired__e') }));
    for (const [object, field] of [['ContentDocumentLink', 'LinkedEntityId'], ['ContentVersion', 'FirstPublishLocationId'], ['Note', 'ParentId'], ['Attachment', 'ParentId']] as const) {
      expect(targets(schema, object, field), `${object}.${field}`).toContain('Thing__c');
      expect(targets(schema, object, field), `${object}.${field}`).toContain('Account');
      expect(targets(schema, object, field), `${object}.${field}`).not.toContain('Fired__e');
    }
  });

  it('lets the series of an activity point to any custom object, in the order of the names, without listing it', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Thing__c'), ...objectFile('Hier__c', '<customSettingsType>Hierarchy</customSettingsType>'), ...objectFile('Fired__e') }));
    for (const name of ['ActivityRecurrence2', 'ActivityRecurrence2Exception']) {
      expect(schema.sobject!(name)).toBeUndefined();
      const fields = schema.sobject!(name, { unlisted: true })!.fields;
      const what = fields.find((f) => f.name === 'WhatId')!.referenceTo!;
      expect(what).toEqual(expect.arrayContaining(['Account', 'Hier__c', 'Thing__c']));
      expect(what).not.toContain('Fired__e');
      expect(what).toEqual([...what].sort());
      expect(fields.find((f) => f.name === 'WhoId')!.referenceTo).toEqual(['Contact', 'Lead']);
    }
  });

  it('leaves the standard targets alone when the project has no custom object', () => {
    const { schema } = openProject(sfdx({ 'force-app/README.md': 'no metadata' }));
    expect(targets(schema, 'Task', 'WhatId')).not.toContain('Thing__c');
    expect(targets(schema, 'ContentDocumentLink', 'LinkedEntityId')).toContain('Account');
  });
});

describe('objects the org makes for the objects of source', () => {
  it('makes Thing__History for an object that tracks history, or has a tracked field', () => {
    const dir = sfdx({
      ...objectFile('Thing__c', '<enableHistory>true</enableHistory>'),
      ...objectFile('Tracked__c'),
      [`${OBJECTS}/Tracked__c/fields/Note__c.field-meta.xml`]: `<CustomField ${NS}><fullName>Note__c</fullName><label>Note</label><type>Text</type><length>9</length><trackHistory>true</trackHistory></CustomField>`,
      ...objectFile('Plain__c'),
    });
    const { schema, ...project } = openProject(dir);
    for (const name of ['Thing__History', 'Tracked__History']) {
      const history = schema.sobject!(name)!;
      expect(history.fields.map((f) => f.name), name).toEqual(expect.arrayContaining(['ParentId', 'Field', 'OldValue', 'NewValue', 'CreatedDate']));
      expect(history.keyPrefix).toMatch(/^[a-z0-9]{3}$/i);
      expect(schema.mayBeType(name)).toBe(true);
    }
    expect(schema.sobject!('Plain__History')).toBeUndefined();
    expect(project.missingStandard).toEqual([]);
  });

  it('makes Thing__Share unless the object is controlled by its parent or open to users inside and outside', () => {
    const model = (name: string, internal: string, external?: string) => objectFile(name, `<sharingModel>${internal}</sharingModel>${external ? `<externalSharingModel>${external}</externalSharingModel>` : ''}`);
    const dir = sfdx({ ...model('Priv__c', 'Private'), ...model('Ro__c', 'Read'), ...model('Rw__c', 'ReadWrite'), ...model('Open__c', 'ReadWrite', 'ReadWrite'), ...model('Kid__c', 'ControlledByParent') });
    const { schema } = openProject(dir);
    for (const name of ['Priv__Share', 'Ro__Share', 'Rw__Share']) {
      expect(schema.sobject!(name)!.fields.map((f) => f.name), name).toEqual(expect.arrayContaining(['ParentId', 'UserOrGroupId', 'AccessLevel', 'RowCause']));
      expect(schema.mayBeType(name)).toBe(true);
    }
    for (const name of ['Open__Share', 'Kid__Share']) expect(schema.sobject!(name), name).toBeUndefined();
    const sharesOf = (name: string) => schema.sobject!(name)!.childRelationships!.filter((r) => r.relationshipName === 'Shares').map((r) => r.childSObject);
    expect([sharesOf('Rw__c'), sharesOf('Open__c')]).toEqual([['Rw__Share'], []]);
  });

  it('has the share objects of standard objects, from the standard schema', () => {
    expect(openProject(sfdx({ 'force-app/README.md': 'x' })).schema.sobject!('AccountShare')).toBeDefined();
  });
});

describe('RecordTypeId, the email message and the org domain', () => {
  it('gives an object RecordTypeId when source declares record types for it, Task included', () => {
    const dir = sfdx({ [`${OBJECTS}/Task/recordTypes/Call.recordType-meta.xml`]: `<RecordType ${NS}><fullName>Call</fullName><active>true</active><label>Call</label></RecordType>` });
    const task = openProject(dir).schema.sobject!('Task')!;
    expect(task.fields.filter((f) => f.name === 'RecordTypeId')).toHaveLength(1);
    expect(task.recordTypes!.map((r) => r.developerName)).toEqual(['Call', 'Master']);
  });

  it('lets EmailMessage.IsExternallyVisible be written', () => {
    const f = openProject(sfdx({ 'force-app/README.md': 'x' })).schema.sobject!('EmailMessage')!.fields.find((x) => x.name === 'IsExternallyVisible')!;
    expect(f).toMatchObject({ createable: true, updateable: true });
  });

  it('has an org domain', () => {
    expect(openProject(sfdx({ 'force-app/README.md': 'x' })).schema.orgDomain!()).toMatch(/\.my\.salesforce\.com$/);
  });
});

describe('the shape of events and custom settings from source', () => {
  it('describes a platform event as the platform does: published, never updated, with a replay Id and no Id', () => {
    const dir = sfdx({
      ...objectFile('Fired__e', '<eventType>StandardVolume</eventType>'),
      [`${OBJECTS}/Fired__e/fields/Note__c.field-meta.xml`]: `<CustomField ${NS}><fullName>Note__c</fullName><label>Note</label><type>Text</type><length>80</length></CustomField>`,
    });
    const event = openProject(dir).schema.sobject!('Fired__e')!;
    const by = (n: string) => event.fields.find((f) => f.name === n)!;
    expect(event.createable).toBe(true);
    expect(event.queryable).toBeUndefined();
    expect(by('ReplayId')).toMatchObject({ type: 'string', length: 1000, nillable: true });
    expect(by('EventUuid')).toMatchObject({ type: 'string', length: 36, nillable: true });
    expect(by('Note__c').createable).toBe(true);
    expect(by('Note__c').updateable).toBeUndefined();
    expect(event.fields.map((f) => f.name)).not.toContain('Id');
  });

  it('gives hierarchy and list custom settings a SetupOwnerId and no OwnerId', () => {
    const { schema } = openProject(sfdx({ ...objectFile('Hier__c', '<customSettingsType>Hierarchy</customSettingsType>'), ...objectFile('List__c', '<customSettingsType>List</customSettingsType>') }));
    for (const name of ['Hier__c', 'List__c']) {
      const names = schema.sobject!(name)!.fields.map((f) => f.name);
      expect(names, name).toContain('SetupOwnerId');
      expect(names, name).not.toContain('OwnerId');
      expect(schema.sobject!(name)!.fields.find((f) => f.name === 'SetupOwnerId')!.referenceTo).toEqual(['Organization', 'Profile', 'User']);
    }
  });
});

describe('objects in metadata API format (`objects/Account.object`)', () => {
  const MDAPI = {
    'unpackaged/pre/objects/Account.object': `<CustomObject ${NS}><fields><fullName>Kind__c</fullName><label>Kind</label><length>10</length><type>Text</type></fields><recordTypes><fullName>Alpha</fullName><active>true</active><label>Alpha</label></recordTypes></CustomObject>`,
  };

  it('is read as fields and record types of the object, which has RecordTypeId only then', () => {
    expect(openProject(sfdx(KINDS)).schema.sobject!('Account')!.fields.some((f) => f.name === 'RecordTypeId')).toBe(false);
    const dir = sfdx({ ...KINDS, ...MDAPI });
    const { schema } = openProject(dir, { sources: [{ path: join(dir, 'unpackaged/pre') }] });
    const account = schema.sobject!('Account')!;
    expect(account.fields.find((f) => f.name === 'Kind__c')?.type).toBe('string');
    expect(account.recordTypes!.map((r) => r.developerName)).toContain('Alpha');
    expect(account.fields.find((f) => f.name === 'RecordTypeId')?.referenceTo).toEqual(['RecordType']);
  });
});

describe('Location fields', () => {
  it('gives a Location field its latitude and longitude, which are the writable fields', () => {
    const files = {
      ...objectFile('Place__c'),
      [`${OBJECTS}/Place__c/fields/Geo__c.field-meta.xml`]: `<CustomField ${NS}><fullName>Geo__c</fullName><label>Geo</label><type>Location</type><scale>6</scale><displayLocationInDecimal>true</displayLocationInDecimal></CustomField>`,
    };
    const fields = openProject(sfdx(files)).schema.sobject!('Place__c')!.fields;
    const by = (n: string) => fields.find((f) => f.name === n)!;
    expect(by('Geo__c')).toMatchObject({ type: 'location' });
    expect(by('Geo__c').createable).toBeFalsy();
    expect(by('Geo__Latitude__s')).toMatchObject({ type: 'double', scale: 6, precision: 9, createable: true, updateable: true });
    expect(by('Geo__Longitude__s')).toMatchObject({ type: 'double', scale: 6, precision: 9, createable: true, updateable: true });
  });
});
