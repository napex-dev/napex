import { describe, expect, it } from 'vitest';
import type { SObjectDescribe, SeedRecord } from '@napex/apex-model';
import { unreadSettings } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const text = (name: string) => ({ name, type: 'string' as const, createable: true as const, updateable: true as const });
const object = (name: string, keyPrefix: string, ...fields: string[]): SObjectDescribe => ({ name, keyPrefix, fields: [{ name: 'Id', type: 'id' }, ...fields.map(text)] });

const owaId = '0D2000000000001CAA';
const owa = (held: Record<string, string>): SeedRecord[] => [{ sobject: 'OrgWideEmailAddress', id: owaId, fields: Object.entries({ Id: owaId, ...held }).map(([name, v]) => ({ name, value: { t: 'String' as const, v } })) }];
const objects = [
  object('Account', '001', 'Name'),
  object('OrgWideEmailAddress', '0D2', 'Address', 'DisplayName'),
  object('Task', '00T', 'Subject', 'WhatId'),
  object('EmailMessage', '02s', 'Subject', 'RelatedToId', 'FromAddress', 'FromName', 'ValidatedFromAddress'),
];

const run = (read: string, held: Record<string, string> = { Address: 'shared@example.com', DisplayName: 'Shared Inbox' }) =>
  orgRuntime({ objects, setupData: owa(held), org: { orgSettings: () => ({ ...unreadSettings(), personAccounts: false, multiCurrency: false, enhancedEmail: false, productSchedules: false }) } }).runAnonymous(`Account a = new Account(Name = 'a'); insert a;
    Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
    m.setToAddresses(new List<String>{ 'a@example.com' }); m.setPlainTextBody('b'); m.setWhatId(a.Id); m.setOrgWideEmailAddressId('${owaId}');
    System.debug(Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m })[0].isSuccess());
    ${read}`);

const outcome = (result: ReturnType<typeof run>) => [result.compileProblem, result.exception, result.notImplemented, result.debug.map((d) => d.message)];

describe('the EmailMessage of an email sent from an org-wide address', () => {
  it.each([
    ['FromAddress', 'shared@example.com'],
    ['FromName', 'Shared Inbox'],
    ['ValidatedFromAddress', 'shared@example.com'],
  ])('holds in %s what the org-wide address row holds', (field, held) => {
    expect(outcome(run(`System.debug([SELECT ${field} FROM EmailMessage].${field});`))).toEqual([null, null, null, ['true', held]]);
  });

  it.each([
    ['FromAddress', { Address: 'Shared@example.com', DisplayName: 'Shared Inbox' }, 'address'],
    ['ValidatedFromAddress', { DisplayName: 'Shared Inbox' }, 'address'],
    ['FromName', { Address: 'shared@example.com' }, 'name'],
    ['FromName', { Address: 'shared@example.com', DisplayName: ' ' }, 'name'],
  ] as const)('stops with a Gap where %s is read of a row no recording covers', (field, held, part) => {
    expect(run(`System.debug([SELECT ${field} FROM EmailMessage].${field});`, held).notImplemented?.replace(/ \(.*/, '')).toContain(`the ${field} of an email sent from an org-wide address whose ${part}`);
  });

  it('is saved, and a run that does not read its sender goes on', () => {
    expect(outcome(run(`System.debug([SELECT RelatedToId FROM EmailMessage].size());`, {}))).toEqual([null, null, null, ['true', '1']]);
  });
});
