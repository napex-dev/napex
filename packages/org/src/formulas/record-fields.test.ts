import { boolean, decimal, Decimal, newSObject, setField, sobjectOf, string, type FieldDescribe, type SeedRecord, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { createOrgRun } from '../records/index.ts';
import { evaluateFlowFormula, fieldsSource, fieldValue, formulaHost, storedFieldValue, storedSource } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const field = (name: string, type = 'string', extra: Partial<FieldDescribe> = {}): FieldDescribe => ({ name, type, ...extra });
const object = (name: string, keyPrefix: string, ...fields: FieldDescribe[]): SObjectDescribe => ({ name, keyPrefix, fields: [field('Id', 'id'), field('IsDeleted', 'boolean'), ...fields] });
const personFields = [field('Name', 'string', { nameField: true }), field('FirstName'), field('LastName')];

const contact = object('Contact', '003', ...personFields, field('MailingAddress', 'address'), field('MailingCity'), field('Shout__c', 'string', { formula: 'UPPER(LastName)' }), field('Lines__c', 'double', { scale: 0, rollup: { op: 'count', child: 'Line__c', field: 'Contact__c' } }));
const account = object('Account', '001', ...personFields);
const email = object('EmailMessage', '02s', field('Name', 'string', { nameField: true }), field('Subject'));
const template = object('EmailTemplate', '00X', field('FolderId', 'reference'), field('FolderName'));
const line = object('Line__c', 'a01', field('Contact__c', 'reference', { referenceTo: ['Contact'], relationshipName: 'Contact__r' }), field('User__c', 'reference', { referenceTo: ['User'], relationshipName: 'User__r' }));
const user = object('User', '005', field('Name', 'string', { nameField: true }), field('LastName'));
const objects = [contact, account, email, template, line, user];

const id = (d: SObjectDescribe) => `${d.keyPrefix}5g000000000AAA`;
const person = { FirstName: 'Ada', LastName: 'L' };
const rows: [SObjectDescribe, Record<string, string>][] = [
  [contact, { ...person, MailingCity: 'London' }],
  [account, person],
  [email, {}],
  [template, { FolderId: '0055g000000000AAA' }],
  [line, { Contact__c: id(contact), User__c: '0055g000000000AAA' }],
  [user, { Name: 'Sb User', LastName: 'User' }],
];
const homeless = '00X5g000000000BAA';
const seed: SeedRecord[] = rows.map(([d, values]) => ({ sobject: d.name, id: id(d), fields: Object.entries({ Id: id(d), ...values }).map(([name, v]) => ({ name, value: string(v) })) }));
seed.push({ sobject: template.name, id: homeless, fields: [{ name: 'Id', value: string(homeless) }] });

const run = createOrgRun(fakeOrgHost({ objects, orgData: () => seed }));
const host = formulaHost(run, { loc: undefined as never, customLabel: () => undefined, orgDomain: () => undefined });

const one = decimal(Decimal.fromInt(1));
const GAP = 'gap';
const read = (fn: () => Value): unknown => {
  try {
    return fn();
  } catch (err) {
    expect((err as Error).name).toBe('NotImplementedError');
    return GAP;
  }
};

describe('a field of a record, by reader', () => {

  it.each<[string, SObjectDescribe, string, unknown, unknown]>([
    ['a stored field', contact, 'LastName', string('L'), string('L')],
    ['a formula field', contact, 'Shout__c', string('L'), string('L')],
    ['a roll-up', contact, 'Lines__c', one, one],
    ['IsDeleted', contact, 'IsDeleted', boolean(false), boolean(false)],
    ["a person's Name", contact, 'Name', string('Ada L'), null],
    ["a person account's Name", account, 'Name', string('Ada L'), GAP],
    ['the Name of an email', email, 'Name', string('[No subject]'), GAP],
    ['a compound address', contact, 'MailingAddress', expect.objectContaining({ t: 'Ref' }), expect.objectContaining({ t: 'Ref' })],
    ["a template's FolderName", template, 'FolderName', string('My Personal Email Templates'), GAP],
  ])('%s', (_, d, name, queried, inFormula) => {
    const row = run.store.records.get(id(d))!;
    const f = d.fields.find((x) => x.name === name)!;
    expect(read(() => storedFieldValue(host, row, f))).toEqual(queried);
    expect(read(() => fieldValue(host, storedSource(host, row), f, 0))).toEqual(inFormula);
    expect(read(() => fieldValue(host, fieldsSource(host, d, row.fields), f, 0))).toEqual(inFormula);
  });

  it('has no FolderName without a folder', () => {
    expect(storedFieldValue(host, run.store.records.get(homeless)!, template.fields.find((f) => f.name === 'FolderName')!)).toBeNull();
  });

  it('is the same through a parent in a flow formula', () => {
    const record = newSObject(line);
    for (const [key, slot] of run.store.records.get(id(line))!.fields) sobjectOf(record)!.fields.set(key, slot);
    const flow = (expression: string) => evaluateFlowFormula(host, { expression, type: 'string', object: line, record, what: 'flow formula' });
    expect(() => flow('IF(ISBLANK({!$Record.Contact__r.MailingAddress}), "y", "n")')).toThrow('a compound address');
    expect(flow('{!$Record.Contact__r.LastName} & "|" & {!$Record.Contact__r.Name} & {!$Record.User__r.Name} & "|" & TEXT({!$Record.Contact__r.Lines__c})')).toEqual(string('L||1'));
  });
});

describe('a flow formula', () => {
  it('is typed by the fields of its own object when another object has the same text', () => {
    const read = (type: string) => {
      const d = object(`Typed_${type}__c`, 'a02', field('X__c', type));
      const record = newSObject(d);
      setField(sobjectOf(record)!, d.fields.at(-1)!, string('a'));
      return evaluateFlowFormula(host, { expression: 'INCLUDES({!$Record.X__c}, "a")', type: 'boolean', object: d, record, what: 'flow formula' });
    };
    expect(() => read('string')).toThrow('received Text');
    expect(read('multipicklist')).toEqual(boolean(true));
  });
});
