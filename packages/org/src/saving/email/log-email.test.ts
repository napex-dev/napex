import { describe, expect, it } from 'vitest';
import { fakeHost } from '../../../test/fake-host.ts';
import { string, type LoggedEmail, type SObjectDescribe } from '@napex/apex-model';
import { logEmail } from './log-email.ts';

const mail = (stated: Partial<LoggedEmail> = {}): LoggedEmail => ({ addresses: ['a@example.com'], recipientId: null, relatedId: null, subject: 's', body: 'b', ...stated });

const orgWide: SObjectDescribe = { name: 'OrgWideEmailAddress', keyPrefix: '0D2', fields: [{ name: 'Id', type: 'id' }, { name: 'Address', type: 'string' }] };

function hostWithOrgWide(address: string) {
  const { host } = fakeHost([orgWide]);
  host.run.store.records.insert(orgWide, new Map([['address', { name: 'Address', value: string(address) }]]));
  return host;
}

const invalidSender = { code: 'INVALID_ARGUMENT_TYPE', text: 'Org-Wide Email provided is not valid. Please fix and try again.\n' };

describe('logEmail', () => {
  it.each(['', 'gone@example.com', 'SHARED@example.com'])('refuses the org-wide address "%s", before its recipient and related record', (orgWideAddress) => {
    const host = hostWithOrgWide('shared@example.com');
    expect(logEmail(host, mail({ orgWideAddress, relatedId: 'abc' }))).toEqual(invalidSender);
    expect(logEmail(host, mail({ orgWideAddress, addresses: [], recipientId: 'abc' }))).toEqual(invalidSender);
  });

  it('stops at an address the org holds with capitals, named in another case', () => {
    expect(() => logEmail(hostWithOrgWide('Shared@example.com'), mail({ orgWideAddress: 'shared@example.com' }))).toThrow('an org-wide address held with capitals');
  });

  it('refuses a template Id that is none before the org-wide address', () => {
    const template = { addresses: ['a@example.com'], recipientId: null, relatedId: null, orgWideAddress: 'gone@example.com', templateId: 'abc' };
    expect(logEmail(hostWithOrgWide('shared@example.com'), template)).toEqual({ code: 'INVALID_INPUT', text: 'email template id not found: abc\n' });
  });

  it('stops at a template the run lacks before the org-wide address', () => {
    const template = { addresses: ['a@example.com'], recipientId: null, relatedId: null, orgWideAddress: 'gone@example.com', templateId: '00X000000000001AAA' };
    expect(() => logEmail(hostWithOrgWide('shared@example.com'), template)).toThrow('a template that is not in the run');
  });

  it('goes on to the recipient with an org-wide address the org has', () => {
    expect(logEmail(hostWithOrgWide('shared@example.com'), mail({ orgWideAddress: 'shared@example.com', relatedId: 'abc' }))).toEqual({ code: 'MALFORMED_ID', text: 'bad id abc\n' });
  });

  it('stops at several addresses, whose order the org does not keep', () => {
    const { host } = fakeHost([]);
    expect(() => logEmail(host, mail({ addresses: ['a@example.com', 'b@example.com'] }))).toThrow('several addresses');
    expect(() => logEmail(host, mail({ addresses: ['a@example.com,b@example.com'] }))).toThrow('several addresses');
  });

  it('refuses an Id that is none', () => {
    const { host } = fakeHost([]);
    expect(logEmail(host, mail({ addresses: [], recipientId: 'abc' }))).toEqual({ code: 'MALFORMED_ID', text: 'bad id abc\n' });
    expect(logEmail(host, mail({ relatedId: 'abc' }))).toEqual({ code: 'MALFORMED_ID', text: 'bad id abc\n' });
  });

  it('refuses a CC address that is none', () => {
    const { host } = fakeHost([]);
    expect(logEmail(host, mail({ cc: 'nope' }))).toEqual({ text: 'Email address is invalid: nope\n' });
  });

  it('stops at several CC addresses, whose order the org does not keep', () => {
    const { host } = fakeHost([]);
    expect(() => logEmail(host, mail({ cc: 'a@example.com,b@example.com' }))).toThrow('several CC or BCC addresses');
  });

  it('refuses a related record of an object whose records take no activities', () => {
    const text = 'SaveAsActivity is not allowed with whatId that is not supported as a task whatId.';
    const plain: SObjectDescribe = { name: 'Plain__c', keyPrefix: 'a00', fields: [{ name: 'Id', type: 'id' }] };
    const task: SObjectDescribe = { name: 'Task', keyPrefix: '00T', fields: [{ name: 'WhatId', type: 'reference', referenceTo: ['Account'] }] };
    const { host } = fakeHost([plain, task]);
    const relatedId = host.run.store.records.insert(plain, new Map());
    expect(logEmail(host, mail({ relatedId }))).toEqual({ code: 'INVALID_ID_FIELD', text: `${text}\n`, hidesCode: true });
  });

  it('stops at a CC entry with a space that is no address', () => {
    const { host } = fakeHost([]);
    expect(() => logEmail(host, mail({ cc: 'kim at example.org' }))).toThrow('the CC or BCC address kim at example.org');
  });
});

