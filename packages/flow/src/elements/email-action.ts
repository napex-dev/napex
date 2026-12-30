// Flow runner: the email actions, Send Email (`emailSimple`) and Email Alert (`emailAlert`), whose alert and template come from source (spec #52, #119).

import { childText, childrenNamed, hasChild, type FlowElement, type XmlNode } from '@napex/schema';
import { ApexException, type LoggedEmail, type Value } from '@napex/apex-model';
import type { Batch, Build, Element, Fault, Frame, Read, Step } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileActionInput, compileValue } from '../resources/references.ts';

const SEND_INPUTS = new Set([
  'emailAddresses',
  'recipientAddresses',
  'emailSubject',
  'emailBody',
  'composeEmailContent',
  'sendRichBody',
  'senderType',
  'senderAddress',
  'useEmailTemplate',
  'emailTemplateId',
  'recipientId',
  'relatedRecordId',
  'logEmailOnSend',
]);

const refusal: Batch<Fault> = {
  perform(entries) {
    for (const entry of entries) entry.fault = entry.request;
  },
};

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

const threadingOff = (fr: Frame, i: Input): boolean => {
  if (i.name !== 'addThreadingTokenToBody') return false;
  const v = i.read(fr);
  return v === null || (v.t === 'Boolean' && !v.v);
};

const isTrue = (v: Value | undefined): boolean => (v?.t === 'Boolean' && v.v) || (v?.t === 'String' && v.v === 'True');

const idOf = (v: Value | undefined): string | null => (v?.t === 'String' && v.v !== '' ? v.v : null);

const textOf = (v: Value | undefined): string => (v?.t === 'String' ? v.v : '');

const NO_TEMPLATE: Refusal = { code: 'REQUIRED_FIELD_MISSING', text: "Because you didn't specify an Email Template ID, the Subject parameter is required.\n" };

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
  code: string;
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
  for (const name of given.keys()) if (!SEND_INPUTS.has(name) && (name !== 'addThreadingTokenToBody' || on(name))) b.gap(el.name, `Send Email with the input ${name}`);
  const templateUnsaid = given.has('emailTemplateId') && !given.has('useEmailTemplate');
  if (!on('logEmailOnSend')) {
    if (templateUnsaid) b.gap(el.name, 'Send Email with a template without useEmailTemplate');
    return;
  }
  const logs = (what: string) => b.gap(el.name, `Send Email that logs ${what}`);
  if (templateUnsaid) logs('a template without useEmailTemplate');
  if (on('sendRichBody')) logs('a rich text body');
  if (given.has('recipientAddresses') && given.get('recipientAddresses')?.name !== 'collectionElements') logs('an email to a collection of addresses');
  if (!on('useEmailTemplate')) return;
  if (given.has('emailSubject') || given.has('emailBody')) logs('a template with a subject or a body of its own');
  if (given.has('emailAddresses') || given.has('recipientAddresses')) logs('a template to an address');
}

export function compileSendEmail(b: Build, el: FlowElement): Element {
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => compileInput(b, el.name, p));
  noteUnbuiltInputs(b, el);
  const next = b.link(el.node);
  const hasFaultPath = hasChild(el.node, 'faultConnector');
  const refuse = (fr: Frame, code: string, text: string, hidesCode?: true): Step => {
    if (hasFaultPath) throw flowGap(fr, el.name, `Send Email that fails (${code}) on a path with a fault connector`);
    return { batch: refusal, request: { code, message: text, unhandled: fr.host.runningTest() ? text : `${text} Error ID: 1-1 (1)`, ...(hidesCode && { hidesCode }) }, then: next() };
  };
  const named = (fr: Frame, name: string) => inputs.find((i) => i.name === name)?.read(fr);
  type To = Pick<LoggedEmail, 'addresses' | 'recipientId' | 'relatedId' | 'orgWideAddress'>;
  type Gap = (what: string) => Error;
  const written = (fr: Frame, to: To, gap: Gap): LoggedEmail => {
    const subject = named(fr, 'emailSubject');
    const body = named(fr, 'emailBody');
    if (subject?.t !== 'String' || isBlank(subject) || body?.t !== 'String' || isBlank(body)) throw gap('an email without a subject or a body');
    return { ...to, subject: subject.v, body: body.v };
  };
  const templated = (fr: Frame, to: To, gap: Gap): LoggedEmail | Refusal => {
    if (inputs.some((i) => i.name === 'emailSubject' || i.name === 'emailBody')) throw gap('a template with a subject or a body of its own');
    if (to.addresses.length) throw gap('a template to an address');
    const templateId = idOf(named(fr, 'emailTemplateId'));
    if (templateId === null) {
      if (to.recipientId === null) throw gap('a template without a template ID or a recipient');
      return NO_TEMPLATE;
    }
    if (to.recipientId === null) return { code: 'REQUIRED_FIELD_MISSING', text: 'Recipient ID is required when using templates\n' };
    return { ...to, templateId };
  };
  const log = (fr: Frame): Step => {
    const gap = (what: string) => flowGap(fr, el.name, `Send Email that logs ${what}`);
    const fromTemplate = isTrue(named(fr, 'useEmailTemplate'));
    if (!fromTemplate && inputs.some((i) => i.name === 'emailTemplateId')) throw gap('a template without useEmailTemplate');
    if (isTrue(named(fr, 'sendRichBody'))) throw gap('a rich text body');
    const sender = named(fr, 'senderType');
    const fromOrgWide = sender?.t === 'String' && sender.v === 'OrgWideEmailAddress';
    if (!fromOrgWide && sender !== undefined && !(sender?.t === 'String' && sender.v === 'CurrentUser')) throw gap('an email from another sender');
    const list = inputs.find((i) => i.name === 'recipientAddresses');
    if (list && !list.list) throw gap('an email to a collection of addresses');
    const addresses = [named(fr, 'emailAddresses'), ...(list?.list?.(fr) ?? [])].flatMap((a) => (a?.t === 'String' && !isBlank(a) ? [a.v] : []));
    const to = { addresses, recipientId: idOf(named(fr, 'recipientId')), relatedId: idOf(named(fr, 'relatedRecordId')), ...(fromOrgWide && { orgWideAddress: textOf(named(fr, 'senderAddress')) }) };
    const mail = fromTemplate ? templated(fr, to, gap) : written(fr, to, gap);
    if ('code' in mail) return refuse(fr, mail.code, mail.text);
    const refused = fr.host.logEmail(mail);
    if (refused) return refuse(fr, refused.code, refused.text, refused.hidesCode);
    for (const i of inputs) i.read(fr);
    return next();
  };
  return {
    name: el.name,
    run(fr) {
      for (const i of inputs) if (!SEND_INPUTS.has(i.name) && !threadingOff(fr, i)) throw flowGap(fr, el.name, `Send Email with the input ${i.name}`);
      if (isTrue(named(fr, 'logEmailOnSend'))) return log(fr);
      const listed = inputs.find((i) => i.name === 'recipientAddresses')?.list?.(fr).some((a) => !isBlank(a)) ?? false;
      if (isTrue(named(fr, 'useEmailTemplate'))) {
        const refused = renderTemplate(fr, el.name, named);
        if (refused) return refuse(fr, refused.code, refused.text);
      }
      else if (inputs.some((i) => i.name === 'emailTemplateId')) throw flowGap(fr, el.name, 'Send Email with a template without useEmailTemplate');
      else if (!listed && isBlank(named(fr, 'emailAddresses'))) {
        if (!inputs.some((i) => i.name === 'recipientAddresses') && idOf(named(fr, 'recipientId')) === null) throw flowGap(fr, el.name, 'Send Email without an address');
        return refuse(fr, 'EMAIL_NOT_PROCESSED_DUE_TO_PRIOR_ERROR', '0 recipients\n');
      }
      const sender = named(fr, 'senderType');
      if (sender !== undefined && !(sender?.t === 'String' && sender.v === 'CurrentUser') && !(sender?.t === 'String' && sender.v === 'OrgWideEmailAddress')) {
        throw flowGap(fr, el.name, `Send Email with the sender ${sender?.t === 'String' ? sender.v : 'null'}`);
      }
      if (sender?.t === 'String' && sender.v === 'OrgWideEmailAddress') {
        const address = named(fr, 'senderAddress');
        const found = address?.t === 'String' && fr.host.hasOrgWideAddress(address.v);
        if (!found) return refuse(fr, 'INVALID_ARGUMENT_TYPE', 'Org-Wide Email provided is not valid. Please fix and try again.\n');
      }
      for (const i of inputs) i.read(fr);
      return next();
    },
  };
}

export function compileEmailAlert(b: Build, el: FlowElement): Element {
  const alertName = childText(el.node, 'actionName') ?? '';
  const [object = '', name = ''] = alertName.split('.');
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => ({ name: childText(p, 'name') ?? '', read: compileValue(b, el.name, p.children.find((c) => c.name === 'value')) }));
  const next = b.link(el.node);
  const alertOf = (fr: Frame) => fr.host.sobject(object)?.emailAlerts?.find((a) => a.name.toLowerCase() === name.toLowerCase());
  return {
    name: el.name,
    run(fr) {
      for (const i of inputs) if (i.name !== 'SObjectRowId') throw flowGap(fr, el.name, `Email Alert with the input ${i.name}`);
      const alert = alertOf(fr);
      if (!alert) throw flowGap(fr, el.name, `email alert ${alertName} is not in the project's source`, 'project-data');
      if (!alert.template) throw flowGap(fr, el.name, `email alert ${alertName} has no template`);
      if (!alert.templateInSource) throw flowGap(fr, el.name, `email template ${alert.template} of email alert ${alertName} is not in the project's source`, 'project-data');
      for (const i of inputs) i.read(fr);
      return next();
    },
  };
}
