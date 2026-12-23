// Email: a single email related to a record by whatId — the check of the record and the Task and EmailMessage a send leaves on it (case messaging/151).

import { MS_PER_DAY, NotImplementedError, boolean, dateValue, datetimeValue, nowMs, string, type NativeContext, type Value } from '@napex/plugin-api';
import { orgStore } from './org-store.ts';
import type { StoredFields } from './record-store.ts';
import { offsetAt } from './dates.ts';
import { runningTimeZone, runningUserId } from './userinfo.ts';

/** The refusal of a whatId, or null when the record is one a send may relate to. A User with saveAsActivity is refused in messaging.ts; a send that does not save the activity is a Gap. */
export function whatProblem(ctx: NativeContext, whatId: string, saveAsActivity: boolean): { code: string; message: string } | null {
  const row = orgStore(ctx).records.get(whatId);
  if (!row || row.deleted) {
    if (/^[0-9a-zA-Z]{15}([0-9a-zA-Z]{3})?$/.test(whatId) && !whatId.startsWith('005')) return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id' };
    throw new NotImplementedError(`sendEmail with the whatId ${whatId}`, ctx.loc);
  }
  if (!saveAsActivity) throw new NotImplementedError('sendEmail with a whatId and saveAsActivity false', ctx.loc);
  return null;
}

const fieldsOf = (values: [string, Value][]): StoredFields => new Map(values.map(([n, v]) => [n.toLowerCase(), { name: n, value: v }]));
const lines = (list: (string | null)[] | null) => (list ?? []).filter((x): x is string => x !== null).join(', ');

/** What a send to an address leaves on the record it is related to: a closed Email Task and the EmailMessage (case messaging/151). */
export function saveEmailActivity(ctx: NativeContext, mail: { whatId: string; subject: string | null; to: (string | null)[] | null; cc: (string | null)[] | null; bcc: (string | null)[] | null; plain: string | null; html: string | null }): void {
  const records = orgStore(ctx).records;
  const task = ctx.sobject('Task');
  const message = ctx.sobject('EmailMessage');
  if (!task || !message) throw new NotImplementedError('the activity of a sent email, in a schema without Task or EmailMessage', ctx.loc);
  const subject = mail.subject ?? '';
  const body = mail.plain ?? mail.html ?? '';
  const now = nowMs();
  const today = Math.floor((now + offsetAt(runningTimeZone(ctx), now)) / MS_PER_DAY);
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
      ['OwnerId', string(runningUserId(ctx))],
      ['Description', string(`To: ${lines(mail.to)}\nCC: ${lines(mail.cc)}\nBCC: ${lines(mail.bcc)}\nAttachment: --none--\n\nSubject: ${subject}\nBody:\n${body}`)],
    ]),
    { asIs: true },
  );
  records.insert(
    message,
    fieldsOf([
      ['Subject', string(subject)],
      ['ToAddress', string(lines(mail.to))],
      // The org fills the sender's address (recorded only as present); the run has none of its own.
      ['FromAddress', string('napex@example.com')],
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
