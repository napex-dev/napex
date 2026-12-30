// Renders a stored email template against a who and a what record (cases tests/Tst_RenderTemplate, dml/262, 1161, 1165).
import { ApexException, NotImplementedError, findField, type RenderedEmail, type Value } from '@napex/apex-model';
import { refuseUnrecordedName, storedFieldValue } from '../../formulas/index.ts';
import { rowsNamed, runningUserId, type StoredRecord } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';

const field = (row: Readonly<StoredRecord>, name: string): Value | undefined => row.fields.get(name.toLowerCase())?.value;
const textOf = (row: Readonly<StoredRecord>, name: string): string | null => {
  const v = field(row, name);
  return v?.t === 'String' ? v.v : null;
};

export const isTemplateId = (id: string): boolean => id.startsWith('00X');

export function templateOf(host: SaveHost, id: string | null): Readonly<StoredRecord> {
  if (id === null || !isTemplateId(id)) throw new ApexException('System.EmailTemplateRenderException', `INVALID_ID_FIELD: The supplied templateId is not a valid EmailTemplate ID: ${id}\n`);
  const row = rowsNamed(host.run, 'EmailTemplate').find((r) => r.id === id);
  if (!row) throw new NotImplementedError('Messaging.renderStoredEmailTemplate of a template that is not in the run', host.loc);
  return row;
}

function recordOf(host: SaveHost, id: string | null, what: string): Readonly<StoredRecord> | null {
  if (id === null) return null;
  const row = host.run.store.records.get(id);
  if (!row || row.deleted) throw new NotImplementedError(`Messaging.renderStoredEmailTemplate with a ${what} that is not a record of the run`, host.loc);
  return row;
}

function printed(host: SaveHost, row: Readonly<StoredRecord>, name: string): string {
  const f = findField(row.describe, name);
  if (!f) return '';
  refuseUnrecordedName(host.formulas, row, f, 'a merge field of');
  const v = storedFieldValue(host.formulas, row, f);
  if (v === null || v === undefined) return '';
  if (v.t === 'String') return v.v;
  if (v.t === 'Integer' || v.t === 'Boolean') return String(v.v);
  throw new NotImplementedError(`a merge field of the type ${v.t} (${row.describe.name}.${name})`, host.loc);
}

const unrecognized = (prefix: string): ApexException =>
  new ApexException(
    'System.EmailTemplateRenderException',
    `EMAIL_TEMPLATE_MERGEFIELD_ERROR: We don't recognize the field prefix ${prefix}. Associate a record that matches the prefix or update the template to remove the merge field from the body, subject, or letterhead.\n`,
  );

interface Merged {
  row: Readonly<StoredRecord> | null;
  name: string;
}

function accountMerge(host: SaveHost, prefix: string, name: string, who: Readonly<StoredRecord> | null, what: Readonly<StoredRecord> | null): Merged | undefined {
  const lead = prefix === 'lead' && name.toLowerCase() === 'company' && who?.describe.name === 'Contact';
  if (prefix !== 'account' && !lead) return undefined;
  const accountId = who?.describe.name === 'Contact' ? textOf(who, 'AccountId') : null;
  const account = what?.describe.name === 'Account' ? what : ((accountId === null ? undefined : host.run.store.records.get(accountId)) ?? null);
  if (account || who?.describe.name !== 'Lead') return { row: account, name: lead ? 'Name' : name };
  if (name.toLowerCase() === 'name') return { row: who, name: 'Company' };
  if (name.toLowerCase() === 'phone' && !textOf(who, 'Phone')) return { row: null, name };
  throw new NotImplementedError(`the merge field Account.${name} of a Lead`, host.loc);
}

const ALOHA = /\{!([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)\}/g;
const LIGHTNING = /\{\{\{([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)\}\}\}/g;

function renderingUser(host: SaveHost, use: Use): Readonly<StoredRecord> {
  if (use === 'send') throw new NotImplementedError('a {!User} merge field in a Send Email that is logged', host.loc);
  const row = host.run.store.records.get(runningUserId(host.run));
  if (!row) throw new NotImplementedError('a {!User} merge field, as the run has no record of the running user. Name it with --user-name', host.loc);
  return row;
}

type Use = 'render' | 'send';

function merge(host: SaveHost, source: string | null, lightning: boolean, who: Readonly<StoredRecord> | null, what: Readonly<StoredRecord> | null, html: boolean, use: Use): string | null {
  if (source === null) return null;
  const known = (row: Readonly<StoredRecord> | null, prefix: string) => row?.describe.name.toLowerCase() === prefix.toLowerCase();
  const out = source.replace(lightning ? LIGHTNING : ALOHA, (_m, prefix: string, field: string) => {
    const p = prefix.toLowerCase();
    const account = lightning ? undefined : accountMerge(host, p, field, who, what);
    let name = field;
    let row: Readonly<StoredRecord> | null | undefined;
    if (lightning) {
      if (p === 'recipient') {
        if (!who) throw unrecognized(prefix);
        row = who;
      } else if (known(what, prefix)) row = what;
      else if (['contact', 'user', 'relatedto'].includes(p) || host.sobject(prefix)) throw unrecognized(prefix);
      else throw new NotImplementedError(`the Lightning merge field prefix ${prefix}`, host.loc);
    } else if (account) ({ row, name } = account);
    else if (p === 'user') row = renderingUser(host, use);
    else if (known(who, prefix) || (['lead', 'contact'].includes(p) && who && ['contact', 'lead'].includes(who.describe.name.toLowerCase()))) row = who;
    else if (known(what, prefix)) row = what;
    else if (host.sobject(prefix) && p !== 'organization') row = null;
    else throw new NotImplementedError(`the merge field prefix ${prefix}`, host.loc);
    const text = row ? printed(host, row, name) : '';
    if (html && /[<>&"']/.test(text)) throw new NotImplementedError('a merge field value with a character HTML escapes', host.loc);
    return text;
  });
  if (out.includes(lightning ? '{{{' : '{!')) throw new NotImplementedError(`a merge field of a form not recorded: ${out.slice(out.indexOf(lightning ? '{{{' : '{!')).split('}')[0]}}`, host.loc);
  return out;
}

export function renderStoredTemplate(host: SaveHost, templateId: string | null, whoId: string | null, whatId: string | null, use: Use = 'render'): RenderedEmail {
  const template = templateOf(host, templateId);
  const kind = textOf(template, 'TemplateType');
  const lightning = textOf(template, 'UiType') === 'SFX';
  if (!lightning && kind !== 'text' && kind !== 'custom') throw new NotImplementedError(`Messaging.renderStoredEmailTemplate of a ${kind} template`, host.loc);
  const who = recordOf(host, whoId, 'whoId');
  const what = recordOf(host, whatId, 'whatId');
  const subject = merge(host, textOf(template, 'Subject'), lightning, who, what, false, use);
  const body = textOf(template, 'Body');
  const htmlValue = textOf(template, 'HtmlValue');
  if (use === 'send' && kind === 'custom' && htmlValue === null) throw new NotImplementedError('Send Email that logs a custom template without an HTML body', host.loc);
  if (lightning) return { subject, plainTextBody: use === 'send' ? merge(host, body, true, who, what, false, use) : '', htmlBody: merge(host, htmlValue, true, who, what, true, use) };
  if (body === null && use === 'send' && kind === 'custom') return { subject, plainTextBody: null, htmlBody: merge(host, htmlValue, false, who, what, true, use) };
  if (body === null) throw new NotImplementedError('Messaging.renderStoredEmailTemplate of a template without a plain text body', host.loc);
  if (kind === 'text') return { subject, plainTextBody: merge(host, body, false, who, what, false, use), htmlBody: null };
  return { subject, plainTextBody: merge(host, body, false, who, what, false, use), htmlBody: merge(host, htmlValue, false, who, what, true, use) };
}
