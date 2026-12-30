// Email: the check of the record a single email is related to, and the Task and EmailMessage it leaves (cases messaging/151, 153, 154, tests/Tst_SentEmailFrom, dml/998).

import type { SaveHost } from '../save-host.ts';
import type { SObjectDescribe } from '@napex/apex-model';
import { MS_PER_DAY, NotImplementedError, boolean, dateValue, datetimeValue, nowMs, string, type Value, unreadScalar } from '@napex/apex-model';
import { rowsNamed, runningTimeZone, runningUserId } from '../../records/index.ts';
import type { StoredFields } from '../../records/index.ts';
import { offsetAt } from '@napex/apex-values';

export const isId = (v: string): boolean => /^[0-9a-zA-Z]{15}([0-9a-zA-Z]{3})?$/.test(v);

export function whatProblem(host: SaveHost, whatId: string, saveAsActivity: boolean): { code: string; message: string } | null {
  const row = host.run.store.records.get(whatId);
  if (!row || row.deleted) {
    if (isId(whatId) && !whatId.startsWith('005')) return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id' };
    throw new NotImplementedError(`sendEmail with the whatId ${whatId}`, host.loc);
  }
  if (!saveAsActivity) throw new NotImplementedError('sendEmail with a whatId and saveAsActivity false', host.loc);
  return null;
}

function unreadText(host: SaveHost, feature: string): Value {
  const { loc } = host;
  return unreadScalar('String', () => {
    throw new NotImplementedError(feature, loc);
  });
}

function heldText(host: SaveHost, id: string, field: string): string | undefined {
  const value = host.run.store.records.get(id)?.fields.get(field)?.value;
  return value?.t === 'String' && value.v.trim() ? value.v : undefined;
}

function orgWideSender(host: SaveHost, id: string, part: 'address' | 'name'): string | undefined {
  if (part === 'name') return heldText(host, id, 'displayname');
  const address = heldText(host, id, 'address');
  return address === address?.toLowerCase() ? address : undefined;
}

export function orgWideIdOf(host: SaveHost, address: string): string | null {
  const held = rowsNamed(host.run, 'OrgWideEmailAddress').filter((row) => !row.deleted).map((row) => ({ id: row.id, address: heldText(host, row.id, 'address') }));
  const exact = held.find((row) => row.address === address);
  if (exact) return exact.id;
  const lower = address.toLowerCase();
  if (held.some((row) => row.address !== lower && row.address?.toLowerCase() === lower)) throw new NotImplementedError('Send Email from an org-wide address held with capitals and named in another case', host.loc);
  return null;
}

function userSender(host: SaveHost, part: 'address' | 'name'): string | undefined {
  const user = runningUserId(host.run);
  if (part === 'address') return heldText(host, user, 'email')?.toLowerCase();
  return [heldText(host, user, 'firstname'), heldText(host, user, 'lastname')].filter(Boolean).join(' ') || undefined;
}

type SenderField = 'FromAddress' | 'FromName' | 'ValidatedFromAddress';

export function senderOf(host: SaveHost, field: SenderField, orgWideId: string | null): Value {
  const part = field === 'FromName' ? 'name' : 'address';
  const found = orgWideId === null ? userSender(host, part) : orgWideSender(host, orgWideId, part);
  if (found) return string(found);
  const gap = orgWideId === null
    ? `the ${field} of an email sent by a user the run has no ${part} of`
    : `the ${field} of an email sent from an org-wide address whose ${part} is ${part === 'address' ? 'missing or not in lower case' : 'missing'}`;
  return unreadText(host, gap);
}

export type Body = string | { unread: string } | null;

const bodyValue = (host: SaveHost, body: Body): Value | null => (body === null ? null : typeof body === 'string' ? string(body) : unreadText(host, body.unread));

function description(host: SaveHost, to: string, cc: string, bcc: string, subject: string, body: Body, files: readonly string[]): Value {
  if (body !== null && typeof body !== 'string') return unreadText(host, body.unread);
  return string(`To: ${to}\nCC: ${cc}\nBCC: ${bcc}\nAttachment: ${files.join(', ') || '--none--'}\n\nSubject: ${subject}\nBody:\n${body ?? ''}`);
}

function caseDescription(host: SaveHost, to: string, cc: string, bcc: string, subject: string, body: Body): Value {
  if (body !== null && typeof body !== 'string') return unreadText(host, body.unread);
  return string(`Additional To: ${to}\nCC: ${cc}\nBCC: ${bcc}\nAttachment: \n\nSubject: ${subject}\nBody:\n${body ?? ''}`);
}

function accountOf(host: SaveHost, whoId: string | null, whatId: string | null): [string, Value][] {
  const what = whatId === null ? undefined : host.run.store.records.get(whatId)?.describe.name;
  if (what === 'Account') return [['AccountId', string(whatId!)]];
  if (what === 'Opportunity') return heldAccount(host, whatId!);
  const own = whoId === null ? undefined : heldText(host, whoId, 'accountid');
  if (own !== undefined && what === 'Case' && heldText(host, whatId!, 'accountid') !== own) return [['AccountId', unreadText(host, 'the AccountId of the task of an email to a contact of another account than its case')]];
  return own === undefined ? [] : [['AccountId', string(own)]];
}

function heldAccount(host: SaveHost, id: string): [string, Value][] {
  const account = heldText(host, id, 'accountid');
  return account === undefined ? [] : [['AccountId', string(account)]];
}

const fieldsOf = (values: [string, Value][]): StoredFields => new Map(values.map(([n, v]) => [n.toLowerCase(), { name: n, value: v }]));
const lines = (list: (string | null)[] | null) => (list ?? []).filter((x): x is string => x !== null).join(', ');

const copyFields = (copies: [string, string][]) => copies.filter(([, list]) => list).map(([name, list]): [string, Value] => [name, string(list)]);

export function insertUnstamped(host: SaveHost, describe: SObjectDescribe, values: [string, Value][]): string {
  const records = host.run.store.records;
  const id = records.insert(describe, fieldsOf(values), { asIs: true });
  records.update(id, (held) => void held.set('id', { name: 'Id', value: string(id) }), { asIs: true });
  return id;
}

export function saveEmailActivity(host: SaveHost, mail: { whoId: string | null; whatId: string | null; subject: string | null; to: (string | null)[] | null; cc: (string | null)[] | null; bcc: (string | null)[] | null; plain: Body; html: Body; taskBody?: Body; templateId?: string; orgWideId: string | null; files?: readonly string[]; ofFlow?: boolean }): string {
  const records = host.run.store.records;
  const task = host.sobject('Task');
  const message = host.sobject('EmailMessage');
  if (!task || !message) throw new NotImplementedError('the activity of a sent email, in a schema without Task or EmailMessage', host.loc, 'project-data');
  const subject = mail.subject ?? '';
  const body = mail.taskBody ?? mail.plain ?? mail.html;
  const now = nowMs();
  const toCase = mail.ofFlow === true && mail.whatId !== null && records.get(mail.whatId)?.describe.name === 'Case';
  const described = () => (toCase ? caseDescription(host, lines(mail.to), lines(mail.cc), lines(mail.bcc), subject, body) : description(host, lines(mail.to), lines(mail.cc), lines(mail.bcc), subject, body, mail.files ?? []));
  const today = Math.floor((now + offsetAt(runningTimeZone(host.run, host.loc), now)) / MS_PER_DAY);
  const taskId = mail.whoId === null && mail.whatId === null ? null : records.insert(
    task,
    fieldsOf([
      ['Subject', string(`Email: ${subject}`)],
      ['Status', string('Completed')],
      ['Priority', string('Normal')],
      ['TaskSubtype', string('Email')],
      ['IsClosed', boolean(true)],
      ['WhoId', mail.whoId === null ? null : string(mail.whoId)],
      ['WhatId', mail.whatId === null ? null : string(mail.whatId)],
      ['ActivityDate', dateValue(today)],
      ['OwnerId', string(runningUserId(host.run))],
      ['Description', described()],
      ...(mail.ofFlow ? accountOf(host, mail.whoId, mail.whatId) : []),
    ]),
  );
  return insertUnstamped(
    host,
    message,
    [
      ['Subject', string(subject)],
      ['ToAddress', string(lines(mail.to))],
      ...(toCase ? [['ParentId', unreadText(host, 'the ParentId of a logged email related to a Case')] as [string, Value]] : []),
      ...(mail.ofFlow ? copyFields([['CcAddress', lines(mail.cc)], ['BccAddress', lines(mail.bcc)]]) : []),
      ['FromAddress', senderOf(host, 'FromAddress', mail.orgWideId)],
      ['FromName', senderOf(host, 'FromName', mail.orgWideId)],
      ['ValidatedFromAddress', senderOf(host, 'ValidatedFromAddress', mail.orgWideId)],
      ['Status', string('3')],
      ['Incoming', boolean(false)],
      ['TextBody', bodyValue(host, mail.plain)],
      ['HtmlBody', bodyValue(host, mail.html)],
      ['RelatedToId', mail.whatId === null ? null : string(mail.whatId)],
      ['ActivityId', taskId === null ? null : string(taskId)],
      ['MessageDate', datetimeValue(now)],
      ...(mail.files?.length ? [['HasAttachment', boolean(true)] as [string, Value]] : []),
      ...(mail.templateId === undefined ? [] : [['EmailTemplateId', string(mail.templateId)] as [string, Value]]),
    ],
  );
}
