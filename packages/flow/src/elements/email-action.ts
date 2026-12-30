// Flow runner: the email actions, Send Email (`emailSimple`) and Email Alert (`emailAlert`), whose alert and template come from source (spec #52, #119).

import { childText, childrenNamed, hasChild, type FlowElement, type XmlNode } from '@napex/schema';
import { ApexException, type LoggedEmail, type Value } from '@napex/apex-model';
import type { Build, Element, Frame, Read, Step } from '../running/compiled.ts';
import { faultPath, refusal } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileActionInput, compileValue } from '../resources/references.ts';

const SEND_INPUTS = new Set([
  'emailAddresses',
  'recipientAddresses',
  'ccRecipientAddressList',
  'bccRecipientAddressList',
  'emailSubject',
  'emailBody',
  'composeEmailContent',
  'sendRichBody',
  'useLineBreaks',
  'senderType',
  'senderAddress',
  'useEmailTemplate',
  'emailTemplateId',
  'recipientId',
  'relatedRecordId',
  'logEmailOnSend',
]);

const THREADING = new Set(['addThreadingTokenToBody', 'addThreadingTokenToSubject']);
const COPIES = ['ccRecipientAddressList', 'bccRecipientAddressList'];
const SENDERS = new Set(['CurrentUser', 'OrgWideEmailAddress']);

const isBlank = (v: Value | undefined): boolean => v === null || v === undefined || (v.t === 'String' && v.v.trim() === '');

function compileInput(b: Build, element: string, p: XmlNode): Input {
  const name = childText(p, 'name') ?? '';
  const value = p.children.find((c) => c.name === 'value');
  const parts = (value?.children ?? []).filter((c) => c.name !== 'inputConfiguratorMode');
  if (parts.length && parts.every((c) => c.name === 'collectionElements')) {
    const reads = parts.map((c) => compileActionInput(b, element, { ...c, name: 'value' }));
    return { name, read: () => null, list: (fr) => reads.map((r) => r(fr)) };
  }
  return { name, read: compileActionInput(b, element, value && { ...value, children: parts }) };
}

const textOf = (v: Value | undefined): string => (v?.t === 'String' ? v.v : '');

const isOff = (v: Value): boolean => v === null || (v.t === 'Boolean' && !v.v);

const listedIn = (v: Value | undefined): string[] => textOf(v).split(',').map((entry) => entry.trim()).filter(Boolean);

const isTrue = (v: Value | undefined): boolean => (v?.t === 'Boolean' && v.v) || (v?.t === 'String' && v.v === 'True');

const idOf = (v: Value | undefined): string | null => (v?.t === 'String' && v.v !== '' ? v.v : null);

const required = (parameter: string): Refusal => ({ code: 'REQUIRED_FIELD_MISSING', text: `Because you didn't specify an Email Template ID, the ${parameter} parameter is required.\n` });
const NO_TEMPLATE = required('Subject');

function renderTemplate(fr: Frame, element: string, named: (fr: Frame, name: string) => Value | undefined): Refusal | undefined {
  const template = idOf(named(fr, 'emailTemplateId'));
  if (template === null) return NO_TEMPLATE;
  try {
    fr.host.renderEmailTemplate(template, idOf(named(fr, 'recipientId')), idOf(named(fr, 'relatedRecordId')));
  } catch (e) {
    if (!(e instanceof ApexException)) throw e;
    const render = /^EMAIL_TEMPLATE_[A-Z_]+: ([^]*)$/.exec(e.message.trim());
    if (render) return { code: 'EMAIL_TEMPLATE_PROCESSING_ERROR', text: `${render[1]}\n` };
    throw flowGap(fr, element, `Send Email with a template that fails to render (${e.message.trim()})`);
  }
  return undefined;
}

interface Refusal {
  code?: string;
  text: string;
}

interface Input {
  name: string;
  read: Read;
  list?: (fr: Frame) => Value[];
}

function noteUnbuiltInputs(b: Build, el: FlowElement): void {
  const given = new Map(childrenNamed(el.node, 'inputParameters').map((p) => [childText(p, 'name') ?? '', p.children.find((c) => c.name === 'value')?.children.find((c) => c.name !== 'inputConfiguratorMode')]));
  const on = (name: string) => given.get(name)?.text === (given.get(name)?.name === 'stringValue' ? 'True' : 'true');
  const has = (...names: string[]) => names.some((name) => given.has(name));
  for (const name of given.keys()) if (!SEND_INPUTS.has(name) && (!THREADING.has(name) || on(name))) b.gap(el.name, `Send Email with the input ${name}`);
  for (const name of COPIES) if (given.get(name)?.name === 'collectionElements') b.gap(el.name, `Send Email with ${name} as a collection`);
  const sender = given.get('senderType');
  const otherSender = sender?.name === 'stringValue' && !SENDERS.has(sender.text) ? sender.text : undefined;
  if (!on('logEmailOnSend')) {
    if (has('emailTemplateId') && !has('useEmailTemplate')) b.gap(el.name, 'Send Email with a template without useEmailTemplate');
    if (!has('useEmailTemplate', 'emailTemplateId', 'emailAddresses', 'recipientAddresses', 'recipientId', 'ccRecipientAddressList')) b.gap(el.name, 'Send Email without an address');
    if (otherSender !== undefined) b.gap(el.name, `Send Email with the sender ${otherSender}`);
    return;
  }
  const logs = (what: string) => b.gap(el.name, `Send Email that logs ${what}`);
  if (otherSender !== undefined) logs('an email from another sender');
  if (has('recipientAddresses') && given.get('recipientAddresses')?.name !== 'collectionElements') logs('an email to a collection of addresses');
  if (has('useEmailTemplate', 'emailTemplateId')) {
    if (given.get('useEmailTemplate')?.name === 'booleanValue' && !on('useEmailTemplate')) logs('a template with useEmailTemplate off');
    if (has('emailSubject', 'emailBody')) logs('a template with a subject or a body of its own');
    return;
  }
  if (!has('emailSubject') || !has('emailBody')) logs('an email without a subject or a body');
  if (!has('emailAddresses', 'recipientAddresses', 'recipientId')) logs('an email without a recipient');
  if (on('sendRichBody') && has('recipientId')) logs('a rich text body to a recipient');
}

export function compileSendEmail(b: Build, el: FlowElement): Element {
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => compileInput(b, el.name, p));
  noteUnbuiltInputs(b, el);
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const next = b.link(el.node);
  const refuse = (fr: Frame, { code, text }: Refusal, hidesCode?: true): Step => {
    if (code === undefined && !onFault && fr.record) throw flowGap(fr, el.name, `the status code of a Send Email fault in a record-triggered flow (${text.trim()})`);
    const request = { code: code ?? 'FLOW_EXCEPTION', message: text, unhandled: fr.host.runningTest() ? text : `${text} Error ID: 1-1 (1)`, ...(hidesCode && { hidesCode }) };
    return { batch: refusal, request, then: next(), ...faultPath(onFault) };
  };
  const named = (fr: Frame, name: string) => inputs.find((i) => i.name === name)?.read(fr);
  const gives = (name: string) => inputs.some((i) => i.name === name);
  const listed = (fr: Frame) => inputs.find((i) => i.name === 'recipientAddresses')?.list?.(fr) ?? [];
  const wrongCopy = (fr: Frame): boolean => {
    const entries = COPIES.flatMap((name) => listedIn(named(fr, name)));
    const wrong = entries.filter((entry) => !entry.includes('@') || entry.includes(';'));
    const unrecorded = entries.find((entry) => !wrong.includes(entry) && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(entry));
    if (unrecorded !== undefined) throw flowGap(fr, el.name, `Send Email with the CC or BCC address ${unrecorded}`);
    return wrong.length > 0;
  };
  const orgWideRefused = (fr: Frame): boolean => {
    const address = named(fr, 'senderAddress');
    return textOf(named(fr, 'senderType')) === 'OrgWideEmailAddress' && !(address?.t === 'String' && fr.host.hasOrgWideAddress(address.v));
  };
  type To = Pick<LoggedEmail, 'addresses' | 'recipientId' | 'relatedId' | 'orgWideAddress' | 'cc' | 'bcc'>;
  type Gap = (what: string) => Error;
  const written = (fr: Frame, to: To, gap: Gap): LoggedEmail | Refusal => {
    const subject = named(fr, 'emailSubject');
    const body = named(fr, 'emailBody');
    const rich = isTrue(named(fr, 'sendRichBody'));
    if (subject?.t !== 'String' || isBlank(subject)) throw gap('an email without a subject or a body');
    if (rich && to.recipientId !== null) throw gap('a rich text body to a recipient');
    if (body?.t !== 'String' || isBlank(body)) {
      if (!rich || !gives('emailBody') || !to.addresses.length || orgWideRefused(fr)) throw gap('an email without a subject or a body');
      return required('Body');
    }
    if (!to.addresses.length && to.recipientId === null) throw gap('an email without a recipient');
    return { ...to, subject: subject.v, body: body.v, ...(rich && { richText: { lineBreaks: isTrue(named(fr, 'useLineBreaks')) } }) };
  };
  const templated = (fr: Frame, to: To, gap: Gap): LoggedEmail | Refusal => {
    if (gives('useEmailTemplate') && !isTrue(named(fr, 'useEmailTemplate'))) throw gap('a template with useEmailTemplate off');
    if (gives('emailSubject') || gives('emailBody')) throw gap('a template with a subject or a body of its own');
    const templateId = idOf(named(fr, 'emailTemplateId'));
    return templateId === null ? NO_TEMPLATE : { ...to, templateId };
  };
  const log = (fr: Frame): Step => {
    const gap = (what: string) => flowGap(fr, el.name, `Send Email that logs ${what}`);
    const sender = named(fr, 'senderType');
    const fromOrgWide = textOf(sender) === 'OrgWideEmailAddress';
    if (sender !== undefined && !SENDERS.has(textOf(sender))) throw gap('an email from another sender');
    const list = inputs.find((i) => i.name === 'recipientAddresses');
    if (list && !list.list) throw gap('an email to a collection of addresses');
    const addresses = [named(fr, 'emailAddresses'), ...listed(fr)].flatMap((a) => (a?.t === 'String' && !isBlank(a) ? [a.v] : []));
    const [cc, bcc] = COPIES.map((name) => textOf(named(fr, name)));
    const to = { addresses, recipientId: idOf(named(fr, 'recipientId')), relatedId: idOf(named(fr, 'relatedRecordId')), ...(fromOrgWide && { orgWideAddress: textOf(named(fr, 'senderAddress')) }), ...(cc && { cc }), ...(bcc && { bcc }) };
    const mail = gives('emailTemplateId') || isTrue(named(fr, 'useEmailTemplate')) ? templated(fr, to, gap) : written(fr, to, gap);
    if ('text' in mail) {
      if (wrongCopy(fr)) throw gap('a CC or BCC address that is no address beside another refusal');
      return refuse(fr, mail);
    }
    const refused = fr.host.logEmail(mail);
    if (refused) return refuse(fr, refused, refused.hidesCode);
    for (const i of inputs) i.read(fr);
    return next();
  };
  const hasRecipient = (fr: Frame): boolean => {
    if (listed(fr).some((a) => !isBlank(a)) || !isBlank(named(fr, 'emailAddresses')) || listedIn(named(fr, 'ccRecipientAddressList')).length) return true;
    if (listedIn(named(fr, 'bccRecipientAddressList')).length) throw flowGap(fr, el.name, 'Send Email to a BCC address alone');
    return false;
  };
  const refusalOfSending = (fr: Frame): Refusal | undefined => {
    if (isTrue(named(fr, 'useEmailTemplate'))) {
      const refused = renderTemplate(fr, el.name, named);
      if (refused) return refused;
    }
    else if (gives('emailTemplateId')) throw flowGap(fr, el.name, 'Send Email with a template without useEmailTemplate');
    else if (!hasRecipient(fr)) {
      if (!gives('recipientAddresses') && idOf(named(fr, 'recipientId')) === null) throw flowGap(fr, el.name, 'Send Email without an address');
      return { code: 'EMAIL_NOT_PROCESSED_DUE_TO_PRIOR_ERROR', text: '0 recipients\n' };
    }
    const sender = named(fr, 'senderType');
    if (sender !== undefined && !SENDERS.has(textOf(sender))) throw flowGap(fr, el.name, `Send Email with the sender ${sender?.t === 'String' ? sender.v : 'null'}`);
    return orgWideRefused(fr) ? { code: 'INVALID_ARGUMENT_TYPE', text: 'Org-Wide Email provided is not valid. Please fix and try again.\n' } : undefined;
  };
  const send = (fr: Frame): Step => {
    const refused = refusalOfSending(fr);
    const wrong = wrongCopy(fr);
    if (refused && wrong) throw flowGap(fr, el.name, 'Send Email with a CC or BCC address that is no address beside another refusal');
    if (refused) return refuse(fr, refused);
    if (wrong) return refuse(fr, { code: 'INVALID_EMAIL_ADDRESS', text: 'One or more email addresses failed validation\n' });
    for (const i of inputs) i.read(fr);
    return next();
  };
  return {
    name: el.name,
    run(fr) {
      for (const i of inputs) {
        if (!SEND_INPUTS.has(i.name) && !(THREADING.has(i.name) && isOff(i.read(fr)))) throw flowGap(fr, el.name, `Send Email with the input ${i.name}`);
        if (COPIES.includes(i.name) && i.list) throw flowGap(fr, el.name, `Send Email with ${i.name} as a collection`);
      }
      return isTrue(named(fr, 'logEmailOnSend')) ? log(fr) : send(fr);
    },
  };
}

export function compileEmailAlert(b: Build, el: FlowElement): Element {
  const alertName = childText(el.node, 'actionName') ?? '';
  const [object = '', name = ''] = alertName.split('.');
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => ({ name: childText(p, 'name') ?? '', read: compileValue(b, el.name, p.children.find((c) => c.name === 'value')) }));
  const unbuilt = inputs.filter((i) => i.name !== 'SObjectRowId').map((i) => b.gap(el.name, `Email Alert with the input ${i.name}`));
  const next = b.link(el.node);
  const alertOf = (fr: Frame) => fr.host.sobject(object)?.emailAlerts?.find((a) => a.name.toLowerCase() === name.toLowerCase());
  return {
    name: el.name,
    run(fr) {
      unbuilt[0]?.(fr);
      const alert = alertOf(fr);
      if (!alert) throw flowGap(fr, el.name, `email alert ${alertName} is not in the project's source`, 'project-data');
      if (!alert.template) throw flowGap(fr, el.name, `email alert ${alertName} has no template`);
      if (!alert.templateInSource) throw flowGap(fr, el.name, `email template ${alert.template} of email alert ${alertName} is not in the project's source`, 'project-data');
      for (const i of inputs) i.read(fr);
      return next();
    },
  };
}
