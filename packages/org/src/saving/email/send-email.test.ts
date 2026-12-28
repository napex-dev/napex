import { describe, expect, it } from 'vitest';
import { fakeHost } from '../../../test/fake-host.ts';
import { sendEmail, type Email } from './send-email.ts';

const mail = (stated: Partial<Email> = {}): Email => ({
  to: ['a@example.com'], cc: null, bcc: null, subject: 's', plainTextBody: 'b', htmlBody: null, senderDisplayName: null,
  saveAsActivity: false, targetObjectId: null, treatTargetAsRecipient: true, whatId: null, orgWideEmailAddressId: null, templateId: null, ...stated,
});

describe('sendEmail', () => {
  it('reports what it refuses for each email and counts one invocation', () => {
    const { host } = fakeHost([]);
    expect(sendEmail(host, [mail(), mail({ to: null })], false).map((e) => e.map((x) => x.code))).toEqual([[], ['REQUIRED_FIELD_MISSING']]);
    expect(host.run.email.counts).toEqual([1]);
  });

  it('refuses the eleventh invocation', () => {
    const { host } = fakeHost([]);
    for (let i = 0; i < 10; i++) sendEmail(host, [mail()], true);
    expect(() => sendEmail(host, [mail()], true)).toThrow('Too many Email Invocations: 11');
  });

  it('stops at the attachments no recording covers', () => {
    const { host } = fakeHost([]);
    const file = { name: 'a.txt', contentType: null, size: 1 };
    const send = (m: Partial<Email>) => () => sendEmail(host, [mail(m)], false);
    expect(send({ files: [{ ...file, contentType: 'text/plain;x' }] })).toThrow('attachment content type text/plain;x');
    expect(send({ files: [{ ...file, size: 3_000_001 }] })).toThrow('more than 3,000,000 bytes');
    expect(send({ files: [null], orgWideEmailAddressId: '0D2000000000001AAA' })).toThrow('a refused attachment and an org-wide email address');
    expect(send({ to: ['bad'], cc: ['worse'] })).toThrow('more than one of To, Cc and Bcc');
  });
});
