// Flow runner: the email actions, Send Email (`emailSimple`) and Email Alert (`emailAlert`), whose alert and template come from source (spec #52, #119).

import { childText, childrenNamed, hasChild, type FlowElement, type XmlNode } from '@napex/schema';
import { feature, platformName, ApexException, addressKind, boolean, string, type LoggedEmail, type Value } from '@napex/apex-model';
import type { Build, Element, Frame, Read, Step } from '../running/compiled.ts';
import { faultPath, refusal } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { compileActionInput, compileTextConstant } from '../resources/constants.ts';
import { compileValue } from '../resources/references.ts';
import { COPIES, NO_TEXT, bccAlone, idOf, isBlank, isTrue, listedIn, noAddress, otherSender, templateWithoutUse, textOf, unbuiltInputs, unbuiltLogging, unbuiltOfDefinition, unbuiltTemplated, unbuiltWritten, type SendInputs, type Unbuilt } from './email-unbuilt.ts';

function compileInput(b: Build, element: string, p: XmlNode): Input {
  const name = childText(p, 'name') ?? '';
  const value = p.children.find((c) => c.name === 'value');
  const parts = value?.children ?? [];
  if (parts.length && parts.every((c) => c.name === 'collectionElements')) {
    const reads = parts.map((c) => compileActionInput(b, element, { ...c, name: 'value' }));
    return { name, read: () => null, list: (fr) => reads.map((r) => r(fr)) };
  }
  return { name, read: compileActionInput(b, element, value) };
}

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

function definedInputs(b: Build, el: FlowElement): SendInputs {
  const given = new Map(childrenNamed(el.node, 'inputParameters').map((p) => [childText(p, 'name') ?? '', p.children.find((c) => c.name === 'value')]));
  const literal = (name: string): Value | undefined => {
    const node = given.get(name);
    const lit = node?.children[0];
    if (!lit) return null;
    if (lit.name === 'booleanValue') return boolean(lit.text === 'true');
    if (lit.name === 'stringValue') return string(lit.text);
    return compileTextConstant(b, node)?.({} as Frame);
  };
  const isList = (name: string) => !!given.get(name)?.children.length && given.get(name)!.children.every((c) => c.name === 'collectionElements');
  return {
    gives: (name) => given.has(name),
    knows: (name) => literal(name) !== undefined,
    value: (name) => literal(name) ?? null,
    isList,
    listed: () => (given.has('recipientAddresses') ? undefined : []),
  };
}

export function compileSendEmail(b: Build, el: FlowElement): Element {
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => compileInput(b, el.name, p));
  const names = inputs.map((i) => i.name);
  const defined = definedInputs(b, el);
  for (const reason of unbuiltOfDefinition(defined, names)) b.gap(el.name, reason);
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
  const given = (fr: Frame): SendInputs => ({
    gives,
    knows: () => true,
    value: (name) => named(fr, name) ?? null,
    isList: (name) => !!inputs.find((i) => i.name === name)?.list,
    listed: () => listed(fr),
  });
  const stopAt = (fr: Frame, ...rules: Unbuilt[]): void => {
    for (const rule of rules) {
      const reason = rule(given(fr));
      if (reason !== undefined) throw flowGap(fr, el.name, reason.text);
    }
  };
  const wrongCopy = (fr: Frame): boolean => {
    const entries = COPIES.flatMap((name) => listedIn(named(fr, name)));
    const unrecorded = entries.find((entry) => addressKind(entry) === 'unrecorded');
    if (unrecorded !== undefined) throw flowGap(fr, el.name, `Send Email with the CC or BCC address ${unrecorded}`);
    return entries.some((entry) => addressKind(entry) === 'wrong');
  };
  const orgWideRefused = (fr: Frame): boolean => {
    const address = named(fr, 'senderAddress');
    return textOf(named(fr, 'senderType')) === 'OrgWideEmailAddress' && !(address?.t === 'String' && fr.host.hasOrgWideAddress(address.v));
  };
  type To = Pick<LoggedEmail, 'addresses' | 'recipientId' | 'relatedId' | 'orgWideAddress' | 'cc' | 'bcc'>;
  const written = (fr: Frame, to: To): LoggedEmail | Refusal => {
    stopAt(fr, ...unbuiltWritten);
    const subject = textOf(named(fr, 'emailSubject'));
    const body = named(fr, 'emailBody');
    if (body?.t !== 'String' || isBlank(body)) {
      if (!to.addresses.length || orgWideRefused(fr)) throw flowGap(fr, el.name, NO_TEXT.text);
      return required('Body');
    }
    return { ...to, subject, body: body.v, ...(isTrue(named(fr, 'sendRichBody')) && { richText: { lineBreaks: isTrue(named(fr, 'useLineBreaks')) } }) };
  };
  const templated = (fr: Frame, to: To): LoggedEmail | Refusal => {
    stopAt(fr, ...unbuiltTemplated);
    const templateId = idOf(named(fr, 'emailTemplateId'));
    return templateId === null ? NO_TEMPLATE : { ...to, templateId };
  };
  const log = (fr: Frame): Step => {
    stopAt(fr, ...unbuiltLogging);
    const fromOrgWide = textOf(named(fr, 'senderType')) === 'OrgWideEmailAddress';
    const addresses = [named(fr, 'emailAddresses'), ...listed(fr)].flatMap((a) => (a?.t === 'String' && !isBlank(a) ? [a.v] : []));
    const [cc, bcc] = COPIES.map((name) => textOf(named(fr, name)));
    const to = { addresses, recipientId: idOf(named(fr, 'recipientId')), relatedId: idOf(named(fr, 'relatedRecordId')), ...(fromOrgWide && { orgWideAddress: textOf(named(fr, 'senderAddress')) }), ...(cc && { cc }), ...(bcc && { bcc }) };
    const mail = gives('emailTemplateId') || isTrue(named(fr, 'useEmailTemplate')) ? templated(fr, to) : written(fr, to);
    if ('text' in mail) {
      if (wrongCopy(fr)) throw flowGap(fr, el.name, 'Send Email that logs a CC or BCC address that is no address beside another refusal');
      return refuse(fr, mail);
    }
    const refused = fr.host.logEmail(mail);
    if (refused) return refuse(fr, refused, refused.hidesCode);
    for (const i of inputs) i.read(fr);
    return next();
  };
  const hasRecipient = (fr: Frame): boolean => {
    if (listed(fr).some((a) => !isBlank(a)) || !isBlank(named(fr, 'emailAddresses')) || listedIn(named(fr, 'ccRecipientAddressList')).length) return true;
    stopAt(fr, bccAlone);
    return false;
  };
  const refusalOfSending = (fr: Frame): Refusal | undefined => {
    if (isTrue(named(fr, 'useEmailTemplate'))) {
      const refused = renderTemplate(fr, el.name, named);
      if (refused) return refused;
    } else {
      stopAt(fr, templateWithoutUse);
      if (!hasRecipient(fr)) {
        stopAt(fr, noAddress);
        return { code: 'EMAIL_NOT_PROCESSED_DUE_TO_PRIOR_ERROR', text: '0 recipients\n' };
      }
    }
    stopAt(fr, otherSender);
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
      stopAt(fr, ...unbuiltInputs(names));
      return isTrue(named(fr, 'logEmailOnSend')) ? log(fr) : send(fr);
    },
  };
}

export function compileEmailAlert(b: Build, el: FlowElement): Element {
  const alertName = childText(el.node, 'actionName') ?? '';
  const [object = '', name = ''] = alertName.split('.');
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => ({ name: childText(p, 'name') ?? '', read: compileValue(b, el.name, p.children.find((c) => c.name === 'value')) }));
  const unbuilt = inputs.filter((i) => i.name !== 'SObjectRowId').map((i) => b.gap(el.name, feature`Email Alert with the input ${platformName(i.name)}`));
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
