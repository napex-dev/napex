import { describe, expect, it } from 'vitest';
import { unreadSettings, type FieldDescribe, type OrgSettings, type SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// A Contact with an Account creates its AccountContactRelation in an org with Contacts to Multiple Accounts (docs/explanation/design/saves.md, case contacts/001).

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
// The Account family reads personAccounts too: the settings of an org that has it off.
const base: OrgSettings = { ...unreadSettings(), personAccounts: false, multiCurrency: false, enhancedEmail: true, productSchedules: false };
const on: OrgSettings = { ...base, contactsToMultipleAccounts: true };
const off: OrgSettings = { ...base, contactsToMultipleAccounts: false };
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);
const relations = `for (AccountContactRelation r : [SELECT AccountId, ContactId, IsDirect FROM AccountContactRelation ORDER BY IsDirect DESC, AccountId]) System.debug('rel ' + (r.AccountId == a1.Id ? 'a1' : 'a2') + ' direct=' + r.IsDirect);`;

describe('an AccountContactRelation made from a Contact', () => {
  it('a Contact insert with an Account makes a direct relation to it', () => {
    const r = runtime(on).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c;\n${relations}`);
    expect(r.exception).toBeNull();
    expect(messages(r)).toEqual(['rel a1 direct=true']);
  });

  it('a Contact without an Account makes none', () => {
    const r = runtime(on).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; insert new Contact(LastName = 'c');\n${relations}`);
    expect(messages(r)).toEqual([]);
  });

  it('runs the relation\'s own triggers, and a refusal there refuses the Contact', () => {
    const rt = runtime(on, [`trigger Acr on AccountContactRelation (before insert, after insert) { System.debug('ACR ' + Trigger.operationType + ' ' + (Trigger.new[0].ContactId != null)); }`]);
    const r = rt.runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; insert new Contact(LastName = 'c', AccountId = a1.Id);`);
    expect(messages(r)).toEqual(['ACR BEFORE_INSERT true', 'ACR AFTER_INSERT true']);
  });

  it('a relation the org refuses fails the Contact insert and leaves no Contact', () => {
    const rt = runtime(on, [`trigger Refuse on AccountContactRelation (before insert) { for (AccountContactRelation r : Trigger.new) r.addError('relation refused'); }`]);
    const r = rt.runAnonymous(
      `Account a1 = new Account(Name = 'a'); insert a1; Database.SaveResult s = Database.insert(new Contact(LastName = 'c', AccountId = a1.Id), false);\n` +
        `System.debug(s.isSuccess() + ' ' + s.getErrors()[0].getMessage() + ' ' + [SELECT COUNT() FROM Contact] + ' ' + [SELECT COUNT() FROM AccountContactRelation]);`,
    );
    expect(messages(r)).toEqual(['false relation refused 0 0']);
  });

  it('a change of Account makes the new Account the direct one and keeps the old as indirect', () => {
    const r = runtime(on).runAnonymous(
      `Account a1 = new Account(Name = 'a1'); Account a2 = new Account(Name = 'a2'); insert new List<Account>{ a1, a2 };\n` +
        `Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.AccountId = a2.Id; update c;\n${relations}`,
    );
    expect(r.exception).toBeNull();
    expect(messages(r)).toEqual(['rel a2 direct=true', 'rel a1 direct=false']);
  });

  it('a change back to an Account that has an indirect relation makes that relation direct again', () => {
    const r = runtime(on).runAnonymous(
      `Account a1 = new Account(Name = 'a1'); Account a2 = new Account(Name = 'a2'); insert new List<Account>{ a1, a2 };\n` +
        `Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.AccountId = a2.Id; update c; c.AccountId = a1.Id; update c;\n${relations}`,
    );
    expect(messages(r)).toEqual(['rel a1 direct=true', 'rel a2 direct=false']);
  });

  it('does nothing with the setting off: no relation, and the standard save', () => {
    const r = runtime(off).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.LastName = 'd'; update c; delete c;\nSystem.debug('ok');`);
    expect(r.exception).toBeNull();
    expect(r.notImplemented).toBeNull();
    expect(messages(r)).toEqual(['ok']);
  });

  it('is a Gap naming the setting when the mirror did not read it', () => {
    const r = runtime(unreadSettings()).runAnonymous(`insert new Contact(LastName = 'c');`);
    expect(r.notImplemented).toMatch(/contactsToMultipleAccounts/);
  });

  it('on a change of Account the old relation becomes indirect before the new one is made, both between the Contact\'s triggers', () => {
    const rt = runtime(on, [
      `trigger Acr on AccountContactRelation (before insert, before update) { System.debug('ACR ' + Trigger.operationType + ' direct=' + Trigger.new[0].IsDirect); }`,
      `trigger Con on Contact (before update, after update) { System.debug('CON ' + Trigger.operationType); }`,
    ]);
    const r = rt.runAnonymous(`Account a1 = new Account(Name = 'a1'); Account a2 = new Account(Name = 'a2'); insert new List<Account>{ a1, a2 };\nContact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.AccountId = a2.Id; update c;`);
    expect(messages(r)).toEqual(['ACR BEFORE_INSERT direct=true', 'CON BEFORE_UPDATE', 'ACR BEFORE_UPDATE direct=false', 'ACR BEFORE_INSERT direct=true', 'CON AFTER_UPDATE']);
  });

  it('an Account removed from a Contact with other relations is refused, and nothing changes', () => {
    const r = runtime(on).runAnonymous(
      `Account a1 = new Account(Name = 'a1'); Account a2 = new Account(Name = 'a2'); insert new List<Account>{ a1, a2 };\n` +
        `Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.AccountId = a2.Id; update c;\n` +
        `Database.SaveResult s = Database.update(new Contact(Id = c.Id, AccountId = null), false);\nSystem.debug(s.getErrors()[0].getStatusCode() + ' ' + [SELECT COUNT() FROM AccountContactRelation]);`,
    );
    expect(r.exception).toBeNull();
    expect(messages(r)).toEqual(['CANNOT_REPARENT_RECORD 2']);
  });

  it('a deleted Contact takes its relations with it and they run no triggers', () => {
    const rt = runtime(on, [`trigger Acr on AccountContactRelation (before delete, after delete) { System.debug('ACR delete'); }`]);
    const r = rt.runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; delete c;\nSystem.debug([SELECT COUNT() FROM AccountContactRelation]);`);
    expect(messages(r)).toEqual(['0']);
  });

  it('is a Gap for what no recording shows: an undelete, an Account removed with no other relation', () => {
    const undeleted = runtime(on).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; delete c; undelete c;`);
    expect(undeleted.notImplemented).toMatch(/undelete/);
    const removed = runtime(on).runAnonymous(`Account a1 = new Account(Name = 'a'); insert a1; Contact c = new Contact(LastName = 'c', AccountId = a1.Id); insert c; c.AccountId = null; update c;`);
    expect(removed.notImplemented).toMatch(/AccountId/);
  });
});
