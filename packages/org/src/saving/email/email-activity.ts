// Email: a single email related to a record by whatId — the check of the record and the Task and EmailMessage a send leaves on it (cases messaging/151, 153, tests/Tst_SentEmailFrom).

import type { SaveHost } from '../save-host.ts';
import { MS_PER_DAY, NotImplementedError, boolean, dateValue, datetimeValue, nowMs, string, type Value, unreadScalar } from '@napex/apex-model';
import { runningTimeZone, runningUserId } from '../../records/index.ts';
import type { StoredFields } from '../../records/index.ts';
import { offsetAt } from '@napex/apex-values';

export function whatProblem(host: SaveHost, whatId: string, saveAsActivity: boolean): { code: string; message: string } | null {
  const row = host.run.store.records.get(whatId);
  if (!row || row.deleted) {
    if (/^[0-9a-zA-Z]{15}([0-9a-zA-Z]{3})?$/.test(whatId) && !whatId.startsWith('005')) return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id' };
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

function senderOf(host: SaveHost, field: string, part: 'address' | 'name', orgWide: boolean): Value {
  if (orgWide) return unreadText(host, `the ${field} of an email sent from an org-wide address`);
  const user = host.run.store.records.get(runningUserId(host.run));
  const held = (name: string) => {
    const v = user?.fields.get(name)?.value;
    return v?.t === 'String' && v.v ? v.v : undefined;
  };
  const found = part === 'address' ? held('email')?.toLowerCase() : [held('firstname'), held('lastname')].filter(Boolean).join(' ');
  return found ? string(found) : unreadText(host, `the ${field} of an email sent by a user the run has no ${part} of`);
}

const fieldsOf = (values: [string, Value][]): StoredFields => new Map(values.map(([n, v]) => [n.toLowerCase(), { name: n, value: v }]));
const lines = (list: (string | null)[] | null) => (list ?? []).filter((x): x is string => x !== null).join(', ');

export function saveEmailActivity(host: SaveHost, mail: { whatId: string; subject: string | null; to: (string | null)[] | null; cc: (string | null)[] | null; bcc: (string | null)[] | null; plain: string | null; html: string | null; orgWide: boolean }): void {
  const records = host.run.store.records;
  const task = host.sobject('Task');
  const message = host.sobject('EmailMessage');
  if (!task || !message) throw new NotImplementedError('the activity of a sent email, in a schema without Task or EmailMessage', host.loc, 'project-data');
  const subject = mail.subject ?? '';
  const body = mail.plain ?? mail.html ?? '';
  const now = nowMs();
  const today = Math.floor((now + offsetAt(runningTimeZone(host.run, host.loc), now)) / MS_PER_DAY);
  const taskId = records.insert(
    task,
    fieldsOf([
      ['Subject', string(`Email: ${subject}`)],
      ['Status', string('Completed')],
      ['Priority', string('Normal')],
      ['TaskSubtype', string('Email')],
      ['IsClosed', boolean(true)],
      ['WhatId', string(mail.whatId)],
      ['ActivityDate', dateValue(today)],
      ['OwnerId', string(runningUserId(host.run))],
      ['Description', string(`To: ${lines(mail.to)}\nCC: ${lines(mail.cc)}\nBCC: ${lines(mail.bcc)}\nAttachment: --none--\n\nSubject: ${subject}\nBody:\n${body}`)],
    ]),
    { asIs: true },
  );
  records.insert(
    message,
    fieldsOf([
      ['Subject', string(subject)],
      ['ToAddress', string(lines(mail.to))],
      ['FromAddress', senderOf(host, 'FromAddress', 'address', mail.orgWide)],
      ['FromName', senderOf(host, 'FromName', 'name', mail.orgWide)],
      ['ValidatedFromAddress', senderOf(host, 'ValidatedFromAddress', 'address', mail.orgWide)],
      ['Status', string('3')],
      ['Incoming', boolean(false)],
      ['TextBody', mail.plain === null ? null : string(mail.plain)],
      ['HtmlBody', mail.html === null ? null : string(mail.html)],
      ['RelatedToId', string(mail.whatId)],
      ['ActivityId', string(taskId)],
      ['MessageDate', datetimeValue(now)],
    ]),
    { asIs: true },
  );
}
