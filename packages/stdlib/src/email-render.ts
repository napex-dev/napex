// Rendering a stored email template against a who and a what record: Messaging.renderStoredEmailTemplate and the flow Send Email template (cases tests/Tst_RenderTemplate, dml/262).
// Text and custom templates merge `{!Object.Field}`, Lightning (SFX) templates `{{{Recipient.Field}}}` and `{{{Object.Field}}}`; the rest is a Gap.

import { ApexException, NotImplementedError, findField, type NativeContext, type RenderedEmail, type Value } from '@napex/plugin-api';
import { storedFieldValue } from './formula.ts';
import { orgStore, rowsNamed, type StoredRecord } from './org-store.ts';

const field = (row: Readonly<StoredRecord>, name: string): Value | undefined => row.fields.get(name.toLowerCase())?.value;
const textOf = (row: Readonly<StoredRecord>, name: string): string | null => {
  const v = field(row, name);
  return v?.t === 'String' ? v.v : null;
};

/** The EmailTemplate an Id names; an Id of another object is the org's error, an Id of a template the run lacks a Gap. */
function templateOf(ctx: NativeContext, id: string | null): Readonly<StoredRecord> {
  if (id === null || !/^00X/.test(id)) throw new ApexException('System.EmailTemplateRenderException', `INVALID_ID_FIELD: The supplied templateId is not a valid EmailTemplate ID: ${id}\n`);
  const row = rowsNamed(ctx, 'EmailTemplate').find((r) => r.id === id);
  if (!row) throw new NotImplementedError('Messaging.renderStoredEmailTemplate of a template that is not in the run', ctx.loc);
  return row;
}

/** The record an Id names, which the run must hold; null stays null. */
function recordOf(ctx: NativeContext, id: string | null, what: string): Readonly<StoredRecord> | null {
  if (id === null) return null;
  const row = orgStore(ctx).records.get(id);
  if (!row || row.deleted) throw new NotImplementedError(`Messaging.renderStoredEmailTemplate with a ${what} that is not a record of the run`, ctx.loc);
  return row;
}

/** A field's text as a merge field prints it: a missing or empty field is blank (case tests/Tst_RenderTemplate). A value of another kind is a Gap. */
function printed(ctx: NativeContext, row: Readonly<StoredRecord>, name: string): string {
  const f = findField(row.describe, name);
  if (!f) return '';
  const v = storedFieldValue(ctx, row, f);
  if (v === null || v === undefined) return '';
  if (v.t === 'String') return v.v;
  if (v.t === 'Integer' || v.t === 'Boolean') return String(v.v);
  throw new NotImplementedError(`a merge field of the type ${v.t} (${row.describe.name}.${name})`, ctx.loc);
}

const unrecognized = (prefix: string): ApexException =>
  new ApexException(
    'System.EmailTemplateRenderException',
    `EMAIL_TEMPLATE_MERGEFIELD_ERROR: We don't recognize the field prefix ${prefix}. Associate a record that matches the prefix or update the template to remove the merge field from the body, subject, or letterhead.\n`,
  );

/** The syntaxes: Aloha templates merge `{!Object.Field}`; Lightning ones `{{{Object.Field}}}`. */
const ALOHA = /\{!([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)\}/g;
const LIGHTNING = /\{\{\{([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)\}\}\}/g;

/** Renders one text of a template; `html` texts take no value that HTML would escape (not recorded). */
function merge(ctx: NativeContext, source: string | null, lightning: boolean, who: Readonly<StoredRecord> | null, what: Readonly<StoredRecord> | null, html: boolean): string | null {
  if (source === null) return null;
  const known = (row: Readonly<StoredRecord> | null, prefix: string) => row?.describe.name.toLowerCase() === prefix.toLowerCase();
  const out = source.replace(lightning ? LIGHTNING : ALOHA, (_m, prefix: string, name: string) => {
    const p = prefix.toLowerCase();
    let row: Readonly<StoredRecord> | null | undefined;
    if (lightning) {
      // Recipient is the who; any other prefix is the object of the what, and is unrecognized without it (case tests/Tst_RenderTemplate).
      if (p === 'recipient') {
        if (!who) throw unrecognized(prefix);
        row = who;
      } else if (known(what, prefix)) row = what;
      else if (['contact', 'user', 'relatedto'].includes(p) || ctx.sobject(prefix)) throw unrecognized(prefix);
      else throw new NotImplementedError(`the Lightning merge field prefix ${prefix}`, ctx.loc);
    } else if (known(who, prefix) || (['lead', 'contact'].includes(p) && who && ['contact', 'lead'].includes(who.describe.name.toLowerCase()))) row = who;
    else if (known(what, prefix)) row = what;
    else if (ctx.sobject(prefix) && p !== 'organization') row = null;
    else throw new NotImplementedError(`the merge field prefix ${prefix}`, ctx.loc);
    const text = row ? printed(ctx, row, name) : '';
    if (html && /[<>&"']/.test(text)) throw new NotImplementedError('a merge field value with a character HTML escapes', ctx.loc);
    return text;
  });
  if (out.includes(lightning ? '{{{' : '{!')) throw new NotImplementedError(`a merge field of a form not recorded: ${out.slice(out.indexOf(lightning ? '{{{' : '{!')).split('}')[0]}}`, ctx.loc);
  return out;
}

/**
 * The subject and bodies of a stored template with its merge fields filled from `whoId` and `whatId`. A merge field of a record that is
 * null or lacks the field is blank. Visualforce and HTML (letterhead) templates are a Gap.
 */
export function renderStoredTemplate(ctx: NativeContext, templateId: string | null, whoId: string | null, whatId: string | null): RenderedEmail {
  const template = templateOf(ctx, templateId);
  const kind = textOf(template, 'TemplateType');
  const lightning = textOf(template, 'UiType') === 'SFX';
  if (!lightning && kind !== 'text' && kind !== 'custom') throw new NotImplementedError(`Messaging.renderStoredEmailTemplate of a ${kind} template`, ctx.loc);
  const who = recordOf(ctx, whoId, 'whoId');
  const what = recordOf(ctx, whatId, 'whatId');
  const subject = merge(ctx, textOf(template, 'Subject'), lightning, who, what, false);
  const body = textOf(template, 'Body');
  const htmlValue = textOf(template, 'HtmlValue');
  if (lightning) return { subject, plainTextBody: '', htmlBody: merge(ctx, htmlValue, true, who, what, true) };
  if (body === null) throw new NotImplementedError('Messaging.renderStoredEmailTemplate of a template without a plain text body', ctx.loc);
  if (kind === 'text') return { subject, plainTextBody: merge(ctx, body, false, who, what, false), htmlBody: null };
  return { subject, plainTextBody: merge(ctx, body, false, who, what, false), htmlBody: merge(ctx, htmlValue, false, who, what, true) };
}
