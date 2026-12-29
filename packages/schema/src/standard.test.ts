import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ReadSchema, SObjectSchema } from './format.ts';
import { STANDARD_DIR, buildStandardSchema, openStandardSchema, platformMethodsOf, standardSchemaFiles } from './standard.ts';

const field = (name: string, extra: object = {}) => ({ name, label: name, type: 'string', ...extra });
const account: SObjectSchema = {
  name: 'Account',
  label: 'Account',
  keyPrefix: '001',
  fields: [field('Id', { type: 'id' }), field('Name'), field('Secret__c', { custom: true })],
  childRelationships: [
    { childSObject: 'Contact', field: 'AccountId', relationshipName: 'Contacts' },
    { childSObject: 'Acme__c', field: 'Account__c', relationshipName: 'Acmes__r' },
  ],
  recordTypes: [{ developerName: 'Customer', name: 'Customer', id: '0125g000000AbcdAAA' }],
  validationRules: [{ name: 'Acme_Rule', formula: 'true', message: 'no' }],
};
const read: ReadSchema = {
  from: { org: 'scratch', apiVersion: '68.0' },
  complete: true,
  objects: [account, { name: 'Acme__c', label: 'Acme', custom: true, fields: [field('Id', { type: 'id' })] }, { name: 'Contact', label: 'Contact', fields: [field('Id', { type: 'id' }), field('Email')] }],
  customMetadata: new Map([['Acme_Setting__mdt', [{ DeveloperName: 'X' }]]]),
  records: new Map([['User', [{ Id: '005000000000001', Username: 'someone@acme.com' }]]]),
};

describe('the standard schema', () => {
  it('holds only standard objects, fields and child relationships, and no records or rules', () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-std-'));
    const { manifest } = buildStandardSchema(read, 'default', dir);
    expect(manifest.objects).toEqual([
      { name: 'Account', fields: 2 },
      { name: 'Contact', fields: 2 },
    ]);
    const store = openStandardSchema('68.0', 'default', dir);
    expect(store.sobjectNames()).toEqual(['Account', 'Contact']);
    const a = store.sobject('account')!;
    expect(a.fields.map((f) => f.name)).toEqual(['Id', 'Name']);
    expect(a.childRelationships?.map((c) => c.childSObject)).toEqual(['Contact']);
    expect(a.recordTypes).toBeUndefined();
    expect(a.validationRules).toBeUndefined();
    expect(store.setupRecords()).toEqual([]);
    expect(store.customMetadata('Acme_Setting__mdt')).toEqual([]);
    expect(store.index.from).toEqual({ standard: 'default', apiVersion: '68.0' });
  });

  it('leaves out the picklists the org fills with its users and its hostname, built and committed', () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-std-'));
    const picklist = [{ value: 'someone@acme.com', label: 'Someone', active: true }];
    const email: SObjectSchema = { name: 'EmailMessage', label: 'Email Message', fields: [field('ValidatedFromAddress', { type: 'picklist', picklist })] };
    buildStandardSchema({ ...read, objects: [email] }, 'default', dir);
    expect(openStandardSchema('68.0', 'default', dir).sobject('EmailMessage')!.fields[0]!.picklist).toBeUndefined();
    for (const variant of ['default', 'person-accounts', 'multi-account-contacts', 'communities']) {
      const store = openStandardSchema('68.0', variant);
      for (const [object, name] of [['EmailMessage', 'ValidatedFromAddress'], ['OutgoingEmail', 'ValidatedFromAddress'], ['ManagedContentChannel', 'Domain']] as const) {
        expect(store.sobject(object)?.fields.find((f) => f.name === name)?.picklist, `${variant} ${object}.${name}`).toBeUndefined();
      }
    }
  });

  it('writes the same bytes for the same schema, and a manifest a reviewer can diff', () => {
    const [a, b] = [mkdtempSync(join(tmpdir(), 'napex-std-')), mkdtempSync(join(tmpdir(), 'napex-std-'))];
    buildStandardSchema(read, 'default', a);
    buildStandardSchema(read, 'default', b);
    const files = standardSchemaFiles('68.0', 'default');
    expect(readFileSync(join(a, files.artifact))).toEqual(readFileSync(join(b, files.artifact)));
    expect(readFileSync(join(a, files.manifest), 'utf8')).toContain('"fields": 2');
  });

  it('is committed for the default variant: Account.Name, Contact.Email and Opportunity.StageName, no org needed', () => {
    const store = openStandardSchema('68.0');
    expect(STANDARD_DIR).toContain('standard');
    for (const [object, name] of [['Account', 'Name'], ['Contact', 'Email'], ['Opportunity', 'StageName']] as const) {
      const f = store.sobject(object)?.fields.find((x) => x.name === name);
      expect(f?.label, `${object}.${name}`).toBeTruthy();
    }
    expect(store.sobject('Opportunity')!.fields.find((x) => x.name === 'StageName')!.picklist?.length).toBeGreaterThan(3);
    expect(store.sobjectNames().filter((n) => n.includes('__'))).toEqual([]);
    expect(store.sobjectNames().length).toBeGreaterThan(300);
  });

  it('is committed for the person-accounts variant, which alone has Account.IsPersonAccount', () => {
    const person = openStandardSchema('68.0', 'person-accounts');
    expect(person.sobject('Account')!.fields.some((f) => f.name === 'IsPersonAccount')).toBe(true);
    expect(person.sobject('Account')!.fields.some((f) => f.name === 'PersonEmail')).toBe(true);
    expect(openStandardSchema('68.0').sobject('Account')!.fields.some((f) => f.name === 'IsPersonAccount')).toBe(false);
    expect(person.index.from).toEqual({ standard: 'person-accounts', apiVersion: '68.0' });
  });

  it('is committed for the multi-account-contacts variant, which alone has AccountContactRelation', () => {
    const acr = openStandardSchema('68.0', 'multi-account-contacts');
    expect(acr.sobject('AccountContactRelation')!.fields.some((f) => f.name === 'IsDirect')).toBe(true);
    expect(openStandardSchema('68.0').sobject('AccountContactRelation')).toBeUndefined();
    expect(acr.index.from).toEqual({ standard: 'multi-account-contacts', apiVersion: '68.0' });
  });

  it('names the versions it has when asked for one it lacks', () => {
    expect(() => openStandardSchema('1.0')).toThrow(/no standard schema for API version 1\.0 .*68\.0/);
  });
});

describe('platformMethodsOf', () => {
  it('lists the arguments of each overload under lower-case names, static apart from instance, without ConnectApi', () => {
    const method = (name: string, isStatic: boolean, ...argTypes: string[]) => ({ name, isStatic, argTypes });
    const declared = {
      System: { Id: { methods: [method('valueOf', true, 'String'), method('valueOf', true, 'String', 'Boolean'), method('to15', false)] }, Empty: {} },
      ConnectApi: { Chatter: { methods: [method('get', true)] } },
    };
    expect(platformMethodsOf(declared)).toEqual({ 'system.id': { valueof: { static: [['String'], ['String', 'Boolean']] }, to15: { instance: [[]] } } });
  });
});
