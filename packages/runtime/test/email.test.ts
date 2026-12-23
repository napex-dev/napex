import { describe, expect, it } from 'vitest';
import type { SObjectDescribe, SeedRecord } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// Evidence: recorded in a one-off sandbox send, 2026-12-19 (one-off send, docs/explanation/design/principles.md), not the scratch recorder.
const owaDescribe: SObjectDescribe = {
  name: 'OrgWideEmailAddress',
  keyPrefix: '0D2',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Address', type: 'email' },
  ],
};
const owaId = '0D2000000000001CAA';
const setup: SeedRecord[] = [
  { sobject: 'OrgWideEmailAddress', id: owaId, fields: [{ name: 'Id', value: { t: 'String', v: owaId } as never }, { name: 'Address', value: { t: 'String', v: 'shared-inbox@example.com' } as never }] },
];

const run = (body: string) => {
  const runtime = orgRuntime({ objects: [owaDescribe], setupData: setup });
  runtime.loadClass(`@IsTest private class T { @IsTest static void t() { ${body} } }`, 'T.cls');
  return runtime.runTests('T').methods.map((m) => [m.outcome, m.message]);
};

const mail = `Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
  m.setToAddresses(new List<String>{'a@example.com'}); m.setSubject('s'); m.setPlainTextBody('b'); m.setSaveAsActivity(false);
  OrgWideEmailAddress owa = [SELECT Id FROM OrgWideEmailAddress LIMIT 1]; m.setOrgWideEmailAddressId(owa.Id);`;

describe('sendEmail with an org-wide address (recorded in a one-off sandbox send, 2026-12-19)', () => {
  it('succeeds, counts, and leaves sender name and reply-to null', () => {
    expect(
      run(`${mail}
        System.assertEquals(owa.Id, m.getOrgWideEmailAddressId()); System.assertEquals(null, m.getSenderDisplayName()); System.assertEquals(null, m.getReplyTo());
        System.assertEquals(0, Limits.getEmailInvocations()); System.assertEquals(10, Limits.getLimitEmailInvocations());
        List<Messaging.SendEmailResult> r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{m});
        System.assertEquals(1, r.size()); System.assert(r[0].isSuccess()); System.assertEquals(0, r[0].getErrors().size());
        System.assertEquals(1, Limits.getEmailInvocations());
        System.assertEquals('Messaging.SendEmailResult[getErrors=();isSuccess=true;]', String.valueOf(r[0]));`),
    ).toEqual([['Pass', null]]);
  });

  it('keeps the recorded error for an Id that is not an org-wide address', () => {
    expect(
      run(`${mail} m.setOrgWideEmailAddressId('0D2000000000002CAA');
        Messaging.SendEmailResult r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{m}, false)[0];
        System.assert(!r.isSuccess()); System.assertEquals('Invalid org-wide email address id.', r.getErrors()[0].getMessage());`),
    ).toEqual([['Pass', null]]);
  });
});
