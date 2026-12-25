import { describe, expect, it } from 'vitest';
import { unreadSettings, type FieldDescribe, type OrgSettings, type SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const f = (name: string, extra: Partial<FieldDescribe> = {}): FieldDescribe => ({ name, type: 'string', nillable: true, ...extra });
const account: SObjectDescribe = { name: 'Account', keyPrefix: '001', fields: [{ name: 'Id', type: 'id' }, f('Name', { createable: true })] };
const contact: SObjectDescribe = {
  name: 'Contact',
  keyPrefix: '003',
  fields: [{ name: 'Id', type: 'id' }, f('LastName', { createable: true, updateable: true }), f('AccountId', { type: 'reference', createable: true, updateable: true, referenceTo: ['Account'] })],
};
const relation: SObjectDescribe = {
  name: 'AccountContactRelation',
  keyPrefix: '07k',
  fields: [
    { name: 'Id', type: 'id' },
    f('AccountId', { type: 'reference', createable: true, referenceTo: ['Account'] }),
    f('ContactId', { type: 'reference', createable: true, referenceTo: ['Contact'] }),
    f('IsDirect', { type: 'boolean', createable: true, updateable: true }),
    f('IsActive', { type: 'boolean', createable: true, updateable: true }),
  ],
};
const runtime = (settings: OrgSettings, triggers: string[] = []) => {
  const rt = orgRuntime({ objects: [account, contact, relation], org: { orgSettings: () => settings } });
  triggers.forEach((t, i) => rt.loadTrigger(t, `T${i}.trigger`));
  return rt;
};
const base: OrgSettings = { ...unreadSettings(), personAccounts: false, multiCurrency: false, enhancedEmail: true, productSchedules: false };
const on: OrgSettings = { ...base, contactsToMultipleAccounts: true };
const off: OrgSettings = { ...base, contactsToMultipleAccounts: false };
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);

describe('an AccountContactRelation made from a Contact', () => {
  it('does nothing with the setting off: no relation, and the standard save', () => {
    const r = runtime(off).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.LastName = 'd'; update c; delete c;\nSystem.debug('ok');`);
    expect(r.exception).toBeNull();
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['ok']);
  });

  it('is a Gap naming the setting when the schema did not read it', () => {
    const r = runtime(unreadSettings()).runAnonymous(`insert new Contact(LastName = 'c');`);
    expect(r.notImplemented).toMatch(/contactsToMultipleAccounts/);
  });

  it('is a Gap for what no recording shows: an undelete, an Account removed with no other relation', () => {
    const undeleted = runtime(on).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; delete c; undelete c;`);
    expect(undeleted.notImplemented).toMatch(/undelete/);
    const removed = runtime(on).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.AccountId = null; update c;`);
    expect(removed.notImplemented).toMatch(/AccountId/);
  });
});
