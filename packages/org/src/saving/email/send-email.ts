// Messaging.sendEmail as the org does it: what it refuses in a single email, the invocations and capacity it counts, and the activity it leaves (cases messaging/*, tests/Tst_Email).

import { ApexException, NotImplementedError } from '@napex/apex-model';
import { orgLimitOf, type OrgRun } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import { saveEmailActivity, whatProblem } from './email-activity.ts';
import type { EmailError } from './email-error.ts';
import { activityFileNames, fileRefusals, type EmailFile } from './file-attachments.ts';

export interface Email {
  to: (string | null)[] | null;
  cc: (string | null)[] | null;
  bcc: (string | null)[] | null;
  subject: string | null;
  plainTextBody: string | null;
  htmlBody: string | null;
  senderDisplayName: string | null;
  saveAsActivity: boolean;
  targetObjectId: string | null;
  treatTargetAsRecipient: boolean;
  whatId: string | null;
  orgWideEmailAddressId: string | null;
  templateId: string | null;
  files?: (EmailFile | null)[] | null;
}

export const MAX_EMAIL_INVOCATIONS = 10;
const MAX_TO_ADDRESSES = 100;

function error(code: string, message: string, targetObjectId: string | null = null, detail?: string[]): EmailError {
  return { code, message, fields: [], targetObjectId, ...(detail ? { detail } : {}) };
}

function targetProblem(host: SaveHost, m: Email, target: string): EmailError | null {
  const what = (g: string) => new NotImplementedError(g, host.loc);
  const known = host.run.store.records.get(target);
  const kind = known && !known.deleted ? known.describe.name.toLowerCase() : undefined;
  if (!kind) {
    if (!/^00[53]/.test(target)) throw what('sendEmail with a targetObjectId that is not a user or a contact');
    return error('INVALID_CROSS_REFERENCE_KEY', 'invalid cross reference id', target, ['targetObjectId', target]);
  }
  if (kind !== 'user' && kind !== 'contact') {
    if (kind === 'lead') throw what('sendEmail with a Lead as targetObjectId');
    return error('INVALID_TYPE_FOR_OPERATION', `Only User, Contact, Lead, or Person objects are allowed for targetObjectId: ${target.slice(0, 15)}.`, target);
  }
  if (m.templateId !== null) throw what('sendEmail with a template');
  const address = kind === 'contact' ? known!.fields.get('email')?.value : undefined;
  if (kind === 'contact' && m.treatTargetAsRecipient && (address?.t !== 'String' || !address.v.includes('@'))) {
    return error('INVALID_EMAIL_ADDRESS', `The target object's email address "${address?.t === 'String' ? address.v : 'null'}" is not valid`, target);
  }
  const hasBody = m.plainTextBody !== null || m.htmlBody !== null;
  if (!hasBody) return error('REQUIRED_FIELD_MISSING', 'Email body is required.', target);
  if (kind === 'user' && m.saveAsActivity) return error('INVALID_SAVE_AS_ACTIVITY_FLAG', 'saveAsActivity must be false when sending mail to users.', target);
  const others = [...(m.to ?? []), ...(m.cc ?? []), ...(m.bcc ?? [])];
  if (!m.treatTargetAsRecipient) {
    if (others.length === 0) return error('REQUIRED_FIELD_MISSING', 'Add a recipient (To, CC, or BCC) to send an email.', target);
    throw what('sendEmail with a targetObjectId that is not the recipient, and other recipients');
  }
  if (others.length) throw what('sendEmail with a targetObjectId and other recipients');
  if (kind === 'contact' && m.saveAsActivity) throw what('sendEmail to a Contact target that saves the activity');
  return null;
}

function problems(host: SaveHost, m: Email): EmailError[] {
  const what = (g: string) => new NotImplementedError(g, host.loc);
  const files = fileRefusals(host, m.files ?? []);
  const unlessAFileIsRefused = (e: EmailError | null): EmailError[] => {
    if (e === null) return [];
    if (files.length) throw what('sendEmail with a refused attachment and another refusal');
    return [e];
  };
  if (m.targetObjectId !== null) {
    const refused = unlessAFileIsRefused(targetProblem(host, m, m.targetObjectId));
    return refused.length ? refused : files.map((e) => ({ ...e, targetObjectId: m.targetObjectId }));
  }
  if (m.templateId !== null) {
    return unlessAFileIsRefused(error('REQUIRED_FIELD_MISSING', 'Missing targetObjectId with template'));
  }
  const lists = [['toAddresses', m.to], ['ccAddresses', m.cc], ['bccAddresses', m.bcc]] as const;
  const recipients = lists.flatMap(([field, list]) =>
    (list ?? []).map((a) => {
      if (a === null) throw what('sendEmail with a null address');
      return { field, a };
    }),
  );
  const hasBody = m.plainTextBody !== null || m.htmlBody !== null;
  if (recipients.length === 0) {
    if (!hasBody) throw what('sendEmail with neither recipient nor body');
    return [error('REQUIRED_FIELD_MISSING', 'Add a recipient (To, CC, or BCC) to send an email.')];
  }
  if (!hasBody) return [error('REQUIRED_FIELD_MISSING', 'Email body is required.')];
  if (recipients.length > MAX_TO_ADDRESSES) {
    if ((m.to?.length ?? 0) <= MAX_TO_ADDRESSES) throw what('sendEmail with more than 100 recipients in To, Cc and Bcc together');
    return unlessAFileIsRefused(error('SINGLE_EMAIL_LIMIT_EXCEEDED', 'Email limit exceeded.'));
  }
  const bad: (typeof recipients)[number][] = [];
  for (const to of recipients) {
    const { a } = to;
    if (/^[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/.test(a)) {
      if (a.startsWith('005')) continue;
      throw what(`sendEmail to the Id ${a}`);
    }
    if (/\s/.test(a) || !a.includes('@')) bad.push(to);
    else if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(a)) throw what(`sendEmail with the address ${a}`);
  }
  if (new Set(bad.map((b) => b.field)).size > 1) throw what('sendEmail with invalid addresses in more than one of To, Cc and Bcc');
  const refused = [...bad.map(({ field, a }) => ({ ...error('INVALID_EMAIL_ADDRESS', `Email address is invalid: ${a}`), fields: [field, a] })), ...files];
  if (files.length && m.orgWideEmailAddressId !== null) throw what('sendEmail with a refused attachment and an org-wide email address');
  if (refused.length) return refused;
  if (m.whatId !== null) {
    if (m.saveAsActivity && m.whatId.startsWith('005')) {
      return [{ ...error('INVALID_ID_FIELD', 'SaveAsActivity is not allowed with whatId that is not supported as a task whatId.'), fields: ['whatId', m.whatId] }];
    }
    const found = whatProblem(host, m.whatId, m.saveAsActivity);
    if (found) return [error(found.code, found.message)];
  }
  if (m.orgWideEmailAddressId !== null) {
    if (!m.orgWideEmailAddressId.startsWith('0D2')) return [error('INVALID_ID_FIELD', 'Invalid org-wide email address id.')];
    const owa = host.run.store.records.get(m.orgWideEmailAddressId);
    if (!owa || owa.deleted || owa.describe.name.toLowerCase() !== 'orgwideemailaddress') return [error('INVALID_ID_FIELD', 'Invalid org-wide email address id.')];
    if (m.senderDisplayName !== null) throw what('sendEmail with an org-wide email address and a sender display name');
  }
  return [];
}

export function sendEmail(host: SaveHost, mails: readonly Email[], allOrNone: boolean): EmailError[][] {
  const results = mails.map((m) => problems(host, m));
  const failed = results.findIndex((errors) => errors.length > 0);
  if (allOrNone && failed >= 0) {
    const e = results[failed]![0]!;
    throw new ApexException('System.EmailException', `SendEmail failed. First exception on row ${failed}; first error: ${e.code}, ${e.message}: [${(e.detail ?? e.fields).join(', ')}]`);
  }
  const { counts } = host.run.email;
  const n = ++counts[counts.length - 1]!;
  if (n > MAX_EMAIL_INVOCATIONS) throw new ApexException('System.LimitException', `Too many Email Invocations: ${n}`);
  mails.forEach((m, i) => {
    if (m.whatId !== null && results[i]!.length === 0) saveEmailActivity(host, { whoId: null, whatId: m.whatId, subject: m.subject, to: m.to, cc: m.cc, bcc: m.bcc, plain: m.plainTextBody, html: m.htmlBody, orgWideId: m.orgWideEmailAddressId, files: activityFileNames(host, m.files ?? []) });
  });
  return results;
}

export function reserveEmailCapacity({ email }: OrgRun, addresses: number): void {
  if (email.reserved + addresses > orgLimitOf('SingleEmail')) throw new ApexException('System.HandledException', 'The daily limit for the org would be exceeded by this request');
  email.reserved += addresses;
}
