// A single email a flow logs (Send Email with logEmailOnSend): what the org refuses of its recipient and related record, and the Task, EmailMessage and relations it leaves (cases dml/998, 999, 1000, 1161, 1165).

import { ApexException, NotImplementedError, string, type LoggedEmail, type LogRefusal, type Value } from '@napex/apex-model';
import type { SaveHost } from '../save-host.ts';
import { insertUnstamped, isId, orgWideIdOf, saveEmailActivity, senderOf, whatProblem, type Body } from './email-activity.ts';
import { richBody, textOfHtml, trackedHtml } from './html-body.ts';
import { isTemplateId, renderStoredTemplate, templateOf } from './stored-template.ts';

interface Recipient {
  id: string;
  object: 'Contact' | 'Lead';
  address: string;
}

const codeHidden = (code: string, text: string): LogRefusal => ({ code, text: `${text}\n`, hidesCode: true });

const malformed = (id: string): LogRefusal => ({ code: 'MALFORMED_ID', text: `bad id ${id}\n` });

const gap = (host: SaveHost, what: string) => new NotImplementedError(`Send Email that logs ${what}`, host.loc);

function recipientOf(host: SaveHost, id: string): Recipient | LogRefusal {
  if (!isId(id)) return malformed(id);
  const row = host.run.store.records.get(id);
  const kind = row?.describe.name;
  if (row?.deleted && kind === 'Contact') return codeHidden('ENTITY_IS_DELETED', 'entity is deleted');
  if (!row || row.deleted) throw gap(host, `an email to the recipient ${id}`);
  if (kind === 'Account') return codeHidden('INVALID_TYPE_FOR_OPERATION', `Only User, Contact, Lead, or Person objects are allowed for targetObjectId: ${id.slice(0, 15)}.`);
  if (kind !== 'Contact' && kind !== 'Lead') throw gap(host, `an email to a ${kind} recipient`);
  const address = row.fields.get('email')?.value;
  if (address?.t === 'String' && address.v) return { id, object: kind, address: address.v };
  if (kind === 'Lead') throw gap(host, 'an email to a Lead without an email address');
  return codeHidden('INVALID_EMAIL_ADDRESS', `The target object's email address "null" is not valid`);
}

function relatedProblem(host: SaveHost, id: string, recipient: Recipient | null): LogRefusal | null {
  if (!isId(id)) return malformed(id);
  const row = host.run.store.records.get(id);
  if (row?.deleted) throw gap(host, 'an email related to a deleted record');
  if (!row) {
    const missing = whatProblem(host, id, true);
    return missing && { code: missing.code, text: `${missing.message}\n` };
  }
  const kind = row.describe.name;
  if (kind === 'Contact' && !recipient) return codeHidden('INVALID_ID_FIELD', 'SaveAsActivity is not allowed with whatId that is not supported as a task whatId.');
  if (kind !== 'Account' && kind !== 'Opportunity') throw gap(host, `an email related to a ${kind}`);
  if (recipient?.object !== 'Lead') return null;
  if (kind !== 'Account') throw gap(host, `an email to a Lead related to an ${kind}`);
  return codeHidden('INVALID_ID_FIELD', 'WhatId is not available with saveAsActivity for sending emails to Leads.');
}

interface Content {
  subject: string;
  plain: Body;
  html: Body;
  taskBody?: Body;
  templateId?: string;
}

function gapUnlessRecordedTemplateRefusal(host: SaveHost, mail: LoggedEmail & { templateId: string }, found: LogRefusal): void {
  const recorded = found.code === 'INVALID_EMAIL_ADDRESS' || (found.code === 'INVALID_TYPE_FOR_OPERATION' && mail.relatedId === null);
  if (!recorded) throw gap(host, `an email from a template whose recipient is refused (${found.code})`);
  if ('text' in contentOf(host, mail.templateId, mail.recipientId, mail.relatedId)) throw gap(host, 'an email whose template fails to render and whose recipient is refused');
}

const templateNotFound = (templateId: string): LogRefusal => ({ code: 'INVALID_INPUT', text: `email template id not found: ${templateId}\n` });

const trimmed = (subject: string): string => subject.replace(/ +$/, '');

const cut = (body: string | null): string | null => body?.replace(/\s+$/, '') ?? null;

function contentOf(host: SaveHost, templateId: string, whoId: string | null, whatId: string | null): Content | LogRefusal {
  let rendered;
  try {
    rendered = renderStoredTemplate(host, templateId, whoId, whatId, 'send');
  } catch (e) {
    if (!(e instanceof ApexException)) throw e;
    if (e.message.startsWith('INVALID_ID_FIELD: The supplied templateId')) return templateNotFound(templateId);
    const render = /^EMAIL_TEMPLATE_[A-Z_]+: ([^]*)$/.exec(e.message.trim());
    if (!render) throw gap(host, `an email from a template that fails to render (${e.message.trim()})`);
    return { code: 'EMAIL_TEMPLATE_PROCESSING_ERROR', text: `${render[1]}\n` };
  }
  const { subject, plainTextBody: plain, htmlBody: html } = rendered;
  if (subject === null) throw gap(host, 'an email from a template without a subject');
  if (html === null) return { subject: trimmed(subject), plain: cut(plain), html: null, templateId };
  const derived = textOfHtml(html);
  return { subject: trimmed(subject), plain: cut(plain) || derived, html: trackedHtml(host, html), taskBody: derived, templateId };
}

const listed = (text: string): string[] => text.split(',').map((entry) => entry.trim()).filter(Boolean);

function isAddress(host: SaveHost, entry: string): boolean {
  if (!entry.includes('@') || entry.includes(';')) return false;
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(entry)) throw gap(host, `an email to the address ${entry}`);
  return true;
}

function writtenAddresses(host: SaveHost, mail: LoggedEmail): string[] {
  const [address, ...others] = mail.addresses;
  if (others.length || address?.includes(',')) throw gap(host, 'several addresses');
  if (address === undefined) {
    if (mail.recipientId === null) throw gap(host, 'an email without a recipient');
    return [];
  }
  if (!isAddress(host, address)) throw gap(host, `an email to the address ${address}`);
  return [address];
}

function templateAddresses(host: SaveHost, mail: LoggedEmail): string[] {
  const kept = mail.addresses.flatMap(listed).filter((entry) => isAddress(host, entry));
  if (kept.length > 1) throw gap(host, 'several addresses');
  return kept;
}

function copiesOf(host: SaveHost, text = ''): { kept: string[]; wrong: string[] } {
  const entries = listed(text);
  const kept = entries.filter((entry) => isAddress(host, entry));
  if (kept.length > 1) throw gap(host, 'several CC or BCC addresses');
  return { kept, wrong: entries.filter((entry) => !kept.includes(entry)) };
}

interface Checked {
  content: Content;
  recipient: Recipient | null;
  typed: string[];
  orgWideId: string | null;
}

function orgWideRefusal(host: SaveHost, mail: LoggedEmail): LogRefusal {
  if (mail.templateId !== undefined) {
    if (!isTemplateId(mail.templateId)) return templateNotFound(mail.templateId);
    templateOf(host, mail.templateId);
    if (mail.recipientId === null) throw gap(host, 'an email from a template without a recipient and from an org-wide address that is refused');
  }
  return { code: 'INVALID_ARGUMENT_TYPE', text: 'Org-Wide Email provided is not valid. Please fix and try again.\n' };
}

function noRecipientRefusal(host: SaveHost, templateId: string): LogRefusal {
  if (!isTemplateId(templateId)) return templateNotFound(templateId);
  templateOf(host, templateId);
  return { code: 'REQUIRED_FIELD_MISSING', text: 'Recipient ID is required when using templates\n' };
}

function writtenContent(mail: LoggedEmail & { templateId?: undefined }): Content {
  if (!mail.richText) return { subject: mail.subject, plain: mail.body, html: null };
  const { html, text } = richBody(mail.body, mail.richText.lineBreaks);
  return { subject: mail.subject, plain: text, html };
}

function checked(host: SaveHost, mail: LoggedEmail): Checked | LogRefusal {
  const typed = mail.templateId === undefined ? writtenAddresses(host, mail) : templateAddresses(host, mail);
  const orgWideId = mail.orgWideAddress === undefined ? null : orgWideIdOf(host, mail.orgWideAddress);
  if (mail.orgWideAddress !== undefined && orgWideId === null) return orgWideRefusal(host, mail);
  if (mail.templateId !== undefined && mail.recipientId === null) return noRecipientRefusal(host, mail.templateId);

  const found = mail.recipientId === null ? null : recipientOf(host, mail.recipientId);
  if (found && 'text' in found) {
    if (mail.templateId !== undefined) gapUnlessRecordedTemplateRefusal(host, mail, found);
    else if (mail.relatedId !== null) throw gap(host, `an email whose recipient is refused (${found.code}) with a related record`);
    return found;
  }
  if (found && typed.length && mail.templateId === undefined) throw gap(host, 'an email to a recipient and an address');
  const refused = mail.relatedId === null ? null : relatedProblem(host, mail.relatedId, found);
  let content: Content;
  if (mail.templateId === undefined) content = writtenContent(mail);
  else {
    const rendered = contentOf(host, mail.templateId, mail.recipientId, mail.relatedId !== null && host.run.store.records.get(mail.relatedId) ? mail.relatedId : null);
    if ('text' in rendered) {
      if (refused) throw gap(host, `an email whose template fails to render with a related record that is refused (${refused.code})`);
      return rendered;
    }
    content = rendered;
  }
  return refused ?? { content, recipient: found, typed, orgWideId };
}

function besides(host: SaveHost, typed: string[], recipient: Recipient | null): string[] {
  if (!recipient) return typed;
  const others = typed.filter((address) => address !== recipient.address);
  if (others.some((address) => address.toLowerCase() === recipient.address.toLowerCase())) throw gap(host, 'an email to the address of its recipient, written in another case');
  return others;
}

export function logEmail(host: SaveHost, mail: LoggedEmail): LogRefusal | null {
  const cc = copiesOf(host, mail.cc);
  const bcc = copiesOf(host, mail.bcc);
  const [wrong, ...moreWrong] = [...cc.wrong, ...bcc.wrong];
  if (moreWrong.length) throw gap(host, 'several CC or BCC addresses that are no addresses');
  const found = checked(host, mail);
  if ('text' in found) {
    if (wrong !== undefined) throw gap(host, 'a CC or BCC address that is no address beside another refusal');
    return found;
  }
  if (wrong !== undefined) return { text: `Email address is invalid: ${wrong}\n` };

  const { content, recipient, orgWideId } = found;
  const typed = besides(host, found.typed, recipient);
  const to = [...typed, ...(recipient ? [recipient.address] : [])];
  const messageId = saveEmailActivity(host, { ...content, whoId: recipient?.id ?? null, whatId: mail.relatedId, to: [to.join('; ')], cc: cc.kept, bcc: bcc.kept, orgWideId, holdsCopies: true });
  saveRelations(host, messageId, { typed, recipient, cc: cc.kept, bcc: bcc.kept }, orgWideId);
  return null;
}

const idAndType = (r: Recipient): [string, Value][] => [['RelationId', string(r.id)], ['RelationObjectType', string(r.object)]];

interface Addressed {
  typed: string[];
  recipient: Recipient | null;
  cc: string[];
  bcc: string[];
}

function saveRelations(host: SaveHost, messageId: string, { typed, recipient, cc, bcc }: Addressed, orgWideId: string | null): void {
  const relation = host.sobject('EmailMessageRelation');
  if (!relation) throw new NotImplementedError('the relations of a logged email, in a schema without EmailMessageRelation', host.loc, 'project-data');
  const insert = (type: string, address: Value, more: [string, Value][] = []) => insertUnstamped(host, relation, [['EmailMessageId', string(messageId)], ['RelationType', string(type)], ['RelationAddress', address], ...more]);
  for (const address of typed) insert('ToAddress', string(address));
  if (recipient) insert('ToAddress', string(recipient.address), idAndType(recipient));
  for (const address of cc) insert('CcAddress', string(address));
  for (const address of bcc) insert('BccAddress', string(address));
  insert('FromAddress', senderOf(host, 'FromAddress', orgWideId));
}
