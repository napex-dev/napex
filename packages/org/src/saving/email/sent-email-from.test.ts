import { describe, expect, it } from 'vitest';
import type { SObjectDescribe, SeedRecord } from '@napex/apex-model';
import { unreadSettings } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const text = (name: string) => ({ name, type: 'string' as const, createable: true as const, updateable: true as const });
const object = (name: string, keyPrefix: string, ...fields: string[]): SObjectDescribe => ({ name, keyPrefix, fields: [{ name: 'Id', type: 'id' }, ...fields.map(text)] });

const owaId = '0D2000000000001CAA';
const setup: SeedRecord[] = [{ sobject: 'OrgWideEmailAddress', id: owaId, fields: [{ name: 'Id', value: { t: 'String', v: owaId } }] }];
const objects = [
  object('Account', '001', 'Name'),
  object('OrgWideEmailAddress', '0D2', 'Address'),
  object('Task', '00T', 'Subject', 'WhatId'),
  object('EmailMessage', '02s', 'Subject', 'RelatedToId', 'FromAddress', 'FromName', 'ValidatedFromAddress'),
];

const run = (read: string) =>
  orgRuntime({ objects, setupData: setup, org: { orgSettings: () => ({ ...unreadSettings(), personAccounts: false, multiCurrency: false, enhancedEmail: false, productSchedules: false }) } }).runAnonymous(`Account a = new Account(Name = 'a'); insert a;
    Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
    m.setToAddresses(new List<String>{ 'a@example.com' }); m.setPlainTextBody('b'); m.setWhatId(a.Id); m.setOrgWideEmailAddressId('${owaId}');
    System.debug(Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m })[0].isSuccess());
    ${read}`);

describe('the EmailMessage of an email sent from an org-wide address', () => {
  it('is saved, and a run that does not read its sender goes on', () => {
    const result = run(`System.debug([SELECT RelatedToId FROM EmailMessage].size());`);
    expect([result.compileProblem, result.exception, result.notImplemented, result.debug.map((d) => d.message)]).toEqual([null, null, null, ["true", "1"]]);
  });

  it.each(['FromAddress', 'FromName', 'ValidatedFromAddress'])('stops with a Gap where %s is read', (field) => {
    const result = run(`System.debug([SELECT ${field} FROM EmailMessage].${field});`);
    expect(result.notImplemented?.replace(/ \(.*/, '')).toContain(`the ${field} of an email sent from an org-wide address`);
  });
});
