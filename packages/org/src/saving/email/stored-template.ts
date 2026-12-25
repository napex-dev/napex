// Renders a stored email template against a who and a what record (cases tests/Tst_RenderTemplate, dml/262).
import { ApexException, NotImplementedError, findField, type RenderedEmail, type Value } from '@napex/apex-model';
import { storedFieldValue } from '../../formulas/index.ts';
import { rowsNamed, type StoredRecord } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';

const field = (row: Readonly<StoredRecord>, name: string): Value | undefined => row.fields.get(name.toLowerCase())?.value;
const textOf = (row: Readonly<StoredRecord>, name: string): string | null => {
  const v = field(row, name);
  return v?.t === 'String' ? v.v : null;
};

function templateOf(host: SaveHost, id: string | null): Readonly<StoredRecord> {
  if (id === null || !/^00X/.test(id)) throw new ApexException('System.EmailTemplateRenderException', `INVALID_ID_FIELD: The supplied templateId is not a valid EmailTemplate ID: ${id}\n`);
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

const ALOHA = /\{!([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)\}/g;
const LIGHTNING = /\{\{\{([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)\}\}\}/g;

function merge(host: SaveHost, source: string | null, lightning: boolean, who: Readonly<StoredRecord> | null, what: Readonly<StoredRecord> | null, html: boolean): string | null {
  if (source === null) return null;
  const known = (row: Readonly<StoredRecord> | null, prefix: string) => row?.describe.name.toLowerCase() === prefix.toLowerCase();
  const out = source.replace(lightning ? LIGHTNING : ALOHA, (_m, prefix: string, name: string) => {
    const p = prefix.toLowerCase();
    let row: Readonly<StoredRecord> | null | undefined;
    if (lightning) {
      if (p === 'recipient') {
        if (!who) throw unrecognized(prefix);
        row = who;
      } else if (known(what, prefix)) row = what;
      else if (['contact', 'user', 'relatedto'].includes(p) || host.sobject(prefix)) throw unrecognized(prefix);
      else throw new NotImplementedError(`the Lightning merge field prefix ${prefix}`, host.loc);
    } else if (known(who, prefix) || (['lead', 'contact'].includes(p) && who && ['contact', 'lead'].includes(who.describe.name.toLowerCase()))) row = who;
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

export function renderStoredTemplate(host: SaveHost, templateId: string | null, whoId: string | null, whatId: string | null): RenderedEmail {
  const template = templateOf(host, templateId);
  const kind = textOf(template, 'TemplateType');
  const lightning = textOf(template, 'UiType') === 'SFX';
  if (!lightning && kind !== 'text' && kind !== 'custom') throw new NotImplementedError(`Messaging.renderStoredEmailTemplate of a ${kind} template`, host.loc);
  const who = recordOf(host, whoId, 'whoId');
  const what = recordOf(host, whatId, 'whatId');
  const subject = merge(host, textOf(template, 'Subject'), lightning, who, what, false);
  const body = textOf(template, 'Body');
  const htmlValue = textOf(template, 'HtmlValue');
  if (lightning) return { subject, plainTextBody: '', htmlBody: merge(host, htmlValue, true, who, what, true) };
  if (body === null) throw new NotImplementedError('Messaging.renderStoredEmailTemplate of a template without a plain text body', host.loc);
  if (kind === 'text') return { subject, plainTextBody: merge(host, body, false, who, what, false), htmlBody: null };
  return { subject, plainTextBody: merge(host, body, false, who, what, false), htmlBody: merge(host, htmlValue, false, who, what, true) };
}
