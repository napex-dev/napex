// Flow runner: the email actions, Send Email (`emailSimple`) and Email Alert (`emailAlert`), whose alert and template come from source (spec #52, #119).

import { childText, childrenNamed, hasChild, type FlowElement, type XmlNode } from '@napex/mirror';
import { ApexException, type Value } from '@napex/plugin-api';
import { itemsOf } from './collections.ts';
import type { Build } from './compile.ts';
import type { Batch, Element, Frame, Step } from './compiled.ts';
import type { Fault } from './fault.ts';
import { flowGap } from './gap.ts';
import { compileValue, type Read } from './references.ts';

/** The inputs of Send Email that are built. Another one (a rich body, recipients by record) is a gap. */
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

/** The work of an email the org refused: the interview's fault is the one it made (a batch so that the scheduler fails or routes it like any element's). */
const refusal: Batch<Fault> = {
  perform(entries) {
    for (const entry of entries) entry.fault = entry.request;
  },
};

const isBlank = (v: Value | undefined): boolean => v === null || v === undefined || (v.t === 'String' && v.v.trim() === '');

/** An input's value: the Flow Builder's `inputConfiguratorMode` beside the value is no part of it; `recipientAddresses` is a list of `collectionElements`, each a value. */
function compileInput(b: Build, element: string, p: XmlNode): Input {
  const name = childText(p, 'name') ?? '';
  const value = p.children.find((c) => c.name === 'value');
  const parts = (value?.children ?? []).filter((c) => c.name !== 'inputConfiguratorMode');
  if (parts.length && parts.every((c) => c.name === 'collectionElements')) {
    const reads = parts.map((c) => compileValue(b, element, { ...c, name: 'value' }));
    return { name, read: () => null, list: (fr) => reads.map((r) => r(fr)) };
  }
  return { name, read: compileValue(b, element, value && { ...value, children: parts }) };
}

/** `addThreadingTokenToBody` named with no value (the box left off) or false changes nothing (case dml/311); true adds a token to the body, which no recording shows. */
const threadingOff = (fr: Frame, i: Input): boolean => {
  if (i.name !== 'addThreadingTokenToBody') return false;
  const v = i.read(fr);
  return v === null || (v.t === 'Boolean' && !v.v);
};

const idOf =(v: Value | undefined): string | null => (v?.t === 'String' && v.v !== '' ? v.v : null);

/**
 * The stored template of `emailTemplateId` rendered for `recipientId` and `relatedRecordId` as Messaging.renderStoredEmailTemplate does (cases
 * tests/Tst_RenderTemplate, dml/262): the send then needs no address. A template that fails to render, or an id that is blank, is a refusal
 * (case tests/Tst_RenderTemplateFlowErrors); any other failure to render is a gap.
 */
function renderTemplate(fr: Frame, element: string, named: (fr: Frame, name: string) => Value | undefined): Refusal | undefined {
  const template = idOf(named(fr, 'emailTemplateId'));
  // A template id that is blank because the template does not exist (case tests/Tst_RenderTemplateFlowErrors).
  if (template === null) return { code: 'REQUIRED_FIELD_MISSING', text: "Because you didn't specify an Email Template ID, the Subject parameter is required.\n" };
  try {
    fr.ctx.renderEmailTemplate(template, idOf(named(fr, 'recipientId')), idOf(named(fr, 'relatedRecordId')));
  } catch (e) {
    if (!(e instanceof ApexException)) throw e;
    // A template that fails to render fails the save with the code EMAIL_TEMPLATE_PROCESSING_ERROR and the text after the render's own code (case tests/Tst_RenderTemplateFlowErrors).
    const render = /^EMAIL_TEMPLATE_[A-Z_]+: ([^]*)$/.exec(e.message.trim());
    if (render) return { code: 'EMAIL_TEMPLATE_PROCESSING_ERROR', text: `${render[1]}\n` };
    throw flowGap(fr, element, `Send Email with a template that fails to render (${e.message.trim()})`);
  }
  return undefined;
}

/** What the org refuses an email with: the status code of the save and the text. */
interface Refusal {
  code: string;
  text: string;
}

/** One input of the action: its value, or for a collection the value of each element. */
interface Input {
  name: string;
  read: Read;
  list?: (fr: Frame) => Value[];
}

/**
 * Send Email. The org sends it without adding to `Limits.getEmailInvocations` (case dml/210): nothing here counts against the Apex
 * limit. Recipients are `emailAddresses` or the `recipientAddresses` collection (case dml/256). The sender is the current user by default
 * or by `senderType` CurrentUser; an org-wide address that exists in the org sends too. An org-wide address the org lacks, and a
 * recipient collection with no address, fail the interview with the org's errors (case dml/257). A sender of any other kind and an
 * email with no address input at all are gaps.
 */
export function compileSendEmail(b: Build, el: FlowElement): Element {
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => compileInput(b, el.name, p));
  const next = b.link(el.node);
  const hasFaultPath = hasChild(el.node, 'faultConnector');
  /** An email the org refuses (case dml/257) fails the interview with the status code and text. What a fault connector reads from it is unrecorded: a gap. */
  const refuse = (fr: Frame, code: string, text: string): Step => {
    if (hasFaultPath) throw flowGap(fr, el.name, `Send Email that fails (${code}) on a path with a fault connector`);
    return { batch: refusal, request: { code, message: text, unhandled: `${text} Error ID: 1-1 (1)` }, then: next() };
  };
  const named = (fr: Frame, name: string) => inputs.find((i) => i.name === name)?.read(fr);
  return {
    name: el.name,
    run(fr) {
      for (const i of inputs) if (!SEND_INPUTS.has(i.name) && !threadingOff(fr, i)) throw flowGap(fr, el.name, `Send Email with the input ${i.name}`);
      const listed = inputs.find((i) => i.name === 'recipientAddresses')?.list?.(fr).some((a) => !isBlank(a)) ?? false;
      const use = named(fr, 'useEmailTemplate');
      // The text True turns the template on as the checkbox does (case tests/Tst_FlowEmailTemplateString).
      if ((use?.t === 'Boolean' && use.v) || (use?.t === 'String' && use.v === 'True')) {
        const refused = renderTemplate(fr, el.name, named);
        if (refused) return refuse(fr, refused.code, refused.text);
      }
      else if (inputs.some((i) => i.name === 'emailTemplateId')) throw flowGap(fr, el.name, 'Send Email with a template without useEmailTemplate');
      else if (!listed && isBlank(named(fr, 'emailAddresses'))) {
        // A recipient collection with no address in it is the org's "0 recipients"; no address input at all is unrecorded.
        if (!inputs.some((i) => i.name === 'recipientAddresses')) throw flowGap(fr, el.name, 'Send Email without an address');
        return refuse(fr, 'EMAIL_NOT_PROCESSED_DUE_TO_PRIOR_ERROR', '0 recipients\n');
      }
      const sender = named(fr, 'senderType');
      if (sender !== undefined && !(sender?.t === 'String' && sender.v === 'CurrentUser') && !(sender?.t === 'String' && sender.v === 'OrgWideEmailAddress')) {
        throw flowGap(fr, el.name, `Send Email with the sender ${sender?.t === 'String' ? sender.v : 'null'}`);
      }
      if (sender?.t === 'String' && sender.v === 'OrgWideEmailAddress') {
        const address = named(fr, 'senderAddress');
        const found = address?.t === 'String' && itemsOf(fr.ctx.query('SELECT Id FROM OrgWideEmailAddress WHERE Address = :address', new Map([['address', address]]))).length > 0;
        if (!found) return refuse(fr, 'INVALID_ARGUMENT_TYPE', 'Org-Wide Email provided is not valid. Please fix and try again.\n');
      }
      for (const i of inputs) i.read(fr);
      return next();
    },
  };
}

/**
 * Email Alert: `actionName` is `<Object>.<Alert>`. The alert and its template must be in the project's source; one that is not is a
 * gap naming the flow and element. Like Send Email it adds nothing to the Apex email invocations (case dml/211).
 */
export function compileEmailAlert(b: Build, el: FlowElement): Element {
  const alertName = childText(el.node, 'actionName') ?? '';
  const [object = '', name = ''] = alertName.split('.');
  const inputs = childrenNamed(el.node, 'inputParameters').map((p) => ({ name: childText(p, 'name') ?? '', read: compileValue(b, el.name, p.children.find((c) => c.name === 'value')) }));
  const next = b.link(el.node);
  const alertOf = (fr: Frame) => fr.ctx.sobject(object)?.emailAlerts?.find((a) => a.name.toLowerCase() === name.toLowerCase());
  return {
    name: el.name,
    run(fr) {
      for (const i of inputs) if (i.name !== 'SObjectRowId') throw flowGap(fr, el.name, `Email Alert with the input ${i.name}`);
      const alert = alertOf(fr);
      if (!alert) throw flowGap(fr, el.name, `email alert ${alertName} is not in the project's source`);
      if (!alert.template) throw flowGap(fr, el.name, `email alert ${alertName} has no template`);
      if (!alert.templateInSource) throw flowGap(fr, el.name, `email template ${alert.template} of email alert ${alertName} is not in the project's source`);
      for (const i of inputs) i.read(fr);
      return next();
    },
  };
}
