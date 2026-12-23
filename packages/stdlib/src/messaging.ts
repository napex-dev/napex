// Email: Messaging.SingleEmailMessage, Messaging.sendEmail and the Limits that count it (cases messaging/*, tests/Tst_Email).
// Nothing is delivered. A message that the org would send is counted and reported as sent; what the org does with
// templates or attachments is a gap until recorded.

import {
  ApexException,
  NotImplementedError,
  boolean,
  definePlugin,
  integer,
  string,
  stringOrNull,
  nativeState as stateOf,
  type ApexObject,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { listOf } from './database-results.ts';
import { orgStore } from './org-store.ts';
import { orgLimitOf } from './org-limits.ts';
import { renderStoredTemplate } from './email-render.ts';
import { saveEmailActivity, whatProblem } from './email-activity.ts';
import { statusCode } from './database-results.ts';

interface MessageState {
  to: (string | null)[] | null;
  cc: (string | null)[] | null;
  bcc: (string | null)[] | null;
  subject: string | null;
  plainTextBody: string | null;
  htmlBody: string | null;
  replyTo: string | null;
  senderDisplayName: string | null;
  charset: string | null;
  saveAsActivity: boolean;
  useSignature: boolean;
  bccSender: boolean;
  targetObjectId: string | null;
  /** Whether the target is also the recipient: true unless setTreatTargetObjectAsRecipient(false). */
  treatTargetAsRecipient: boolean;
  whatId: string | null;
  orgWideEmailAddressId: string | null;
  templateId: string | null;
}

interface ResultState {
  errors: ErrorState[];
}
interface ErrorState {
  code: string;
  message: string;
  fields: string[];
  targetObjectId: string | null;
  /** What allOrNone's exception lists after the message when it is not the fields (case messaging/123). */
  detail?: string[];
}

/** Email invocations per limit context: the method's, then Test.startTest's (case tests/Tst_Email). */
interface EmailState {
  counts: number[];
  /** What Messaging.reserveSingleEmailCapacity holds of the org's single emails. */
  reserved: number;
}
const KEY = {};
const emailState = (ctx: NativeContext): EmailState => ctx.runState<EmailState>(KEY, () => ({ counts: [0], reserved: 0 }));

/** Test.startTest: a fresh count of email invocations. */
export const startTestEmail = (ctx: NativeContext): void => void emailState(ctx).counts.push(0);
/** Test.stopTest: the method's count returns. */
export function stopTestEmail(ctx: NativeContext): void {
  const s = emailState(ctx);
  if (s.counts.length > 1) s.counts.pop();
}

/** A message nothing has been set on. */
const blankMessage = (): MessageState => ({
  to: null, cc: null, bcc: null, subject: null, plainTextBody: null, htmlBody: null, replyTo: null, senderDisplayName: null, charset: null,
  saveAsActivity: true, useSignature: true, bccSender: false, targetObjectId: null, treatTargetAsRecipient: true, whatId: null, orgWideEmailAddressId: null, templateId: null,
});

const MAX_INVOCATIONS = 10;
const MAX_TO_ADDRESSES = 100;

const msg = (self: Value) => stateOf<MessageState>(self);
const strings = (ctx: NativeContext, xs: (string | null)[] | null): Value => (xs === null ? null : listOf(ctx, 'String', xs.map(stringOrNull)));

/** The elements of a List<String> argument; a null element is kept (case messaging/007). */
function stringList(v: Value | undefined): (string | null)[] | null {
  if (v === null || v === undefined) return null;
  const items = (v as { v: ApexObject }).v.native as { items?: Value[] } | undefined;
  return (items?.items ?? []).map((x) => (x?.t === 'String' ? x.v : null));
}
/** A String argument where the org's reaction to null was not recorded. */
function text(ctx: NativeContext, v: Value | undefined, what: string): string {
  if (v?.t !== 'String') throw new NotImplementedError(`${what}(null)`, ctx.loc);
  return v.v;
}
/** A Boolean argument; the org's NullPointerException for null was recorded for saveAsActivity only (case messaging/007). */
function flag(ctx: NativeContext, v: Value | undefined, what: string, property: string): boolean {
  if (v?.t !== 'Boolean') {
    if (property === 'saveAsActivity') throw new ApexException('System.NullPointerException', 'Cannot set property saveAsActivity to NULL');
    throw new NotImplementedError(`${what}(null)`, ctx.loc);
  }
  return v.v;
}

function error(code: string, message: string, targetObjectId: string | null = null, detail?: string[]): ErrorState {
  return { code, message, fields: [], targetObjectId, ...(detail ? { detail } : {}) };
}

/**
 * A message addressed by targetObjectId (cases messaging/121-123, tests/Tst_EmailTarget): the target must exist and be
 * a User or a Contact; a User needs a body and saveAsActivity false; a Contact needs an address. Null is a message
 * that is fine to send.
 */
function targetProblem(ctx: NativeContext, m: MessageState, target: string): ErrorState | null {
  const what = (g: string) => new NotImplementedError(g, ctx.loc);
  const known = orgStore(ctx).records.get(target);
  const kind = known && !known.deleted ? known.describe.name.toLowerCase() : undefined;
  if (!kind) {
    if (!/^00[53]/.test(target)) throw what('sendEmail with a targetObjectId that is not a user or a contact');
    return error('INVALID_CROSS_REFERENCE_KEY', 'invalid cross reference id', target, ['targetObjectId', target]);
  }
  if (kind !== 'user' && kind !== 'contact') {
    if (kind === 'lead') throw what('sendEmail with a Lead as targetObjectId');
    return error('INVALID_TYPE_FOR_OPERATION', `Only User, Contact, Lead, or Person objects are allowed for targetObjectId: ${target.slice(0, 15)}.`, target);
  }
  if (m.templateId !== null) throw what('sendEmail with a template');
  const address = kind === 'contact' ? known!.fields.get('email')?.value : undefined;
  if (kind === 'contact' && m.treatTargetAsRecipient && (address?.t !== 'String' || !address.v.includes('@'))) {
    return error('INVALID_EMAIL_ADDRESS', `The target object's email address "${address?.t === 'String' ? address.v : 'null'}" is not valid`, target);
  }
  const hasBody = m.plainTextBody !== null || m.htmlBody !== null;
  if (!hasBody) return error('REQUIRED_FIELD_MISSING', 'Email body is required.', target);
  if (kind === 'user' && m.saveAsActivity) return error('INVALID_SAVE_AS_ACTIVITY_FLAG', 'saveAsActivity must be false when sending mail to users.', target);
  const others = [...(m.to ?? []), ...(m.cc ?? []), ...(m.bcc ?? [])];
  if (!m.treatTargetAsRecipient) {
    if (others.length === 0) return error('REQUIRED_FIELD_MISSING', 'Add a recipient (To, CC, or BCC) to send an email.', target);
    throw what('sendEmail with a targetObjectId that is not the recipient, and other recipients');
  }
  if (others.length) throw what('sendEmail with a targetObjectId and other recipients');
  if (kind === 'contact' && m.saveAsActivity) throw what('sendEmail to a Contact target that saves the activity');
  return null;
}

/** What the org found wrong with one message, in the order it checks (cases messaging/002, 003, 005, 006). */
function problem(ctx: NativeContext, m: MessageState): ErrorState | null {
  const what = (g: string) => new NotImplementedError(g, ctx.loc);
  if (m.targetObjectId !== null) return targetProblem(ctx, m, m.targetObjectId);
  if (m.templateId !== null) {
    return error('REQUIRED_FIELD_MISSING', 'Missing targetObjectId with template');
  }
  const recipients = [...(m.to ?? []), ...(m.cc ?? []), ...(m.bcc ?? [])].map((a) => {
    if (a === null) throw what('sendEmail with a null address');
    return a;
  });
  const hasBody = m.plainTextBody !== null || m.htmlBody !== null;
  if (recipients.length === 0) {
    if (!hasBody) throw what('sendEmail with neither recipient nor body');
    return error('REQUIRED_FIELD_MISSING', 'Add a recipient (To, CC, or BCC) to send an email.');
  }
  if (!hasBody) return error('REQUIRED_FIELD_MISSING', 'Email body is required.');
  if (recipients.length > MAX_TO_ADDRESSES) {
    if ((m.to?.length ?? 0) <= MAX_TO_ADDRESSES) throw what('sendEmail with more than 100 recipients in To, Cc and Bcc together');
    return error('SINGLE_EMAIL_LIMIT_EXCEEDED', 'Email limit exceeded.');
  }
  for (const a of recipients) {
    // A User Id stands for the user's address (messaging/150); other Ids are not recorded.
    if (/^[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/.test(a)) {
      if (a.startsWith('005')) continue;
      throw what(`sendEmail to the Id ${a}`);
    }
    if (/\s/.test(a) || !a.includes('@')) return error('INVALID_EMAIL_ADDRESS', `Email address is invalid: ${a}`);
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(a)) throw what(`sendEmail with the address ${a}`);
  }
  if (m.whatId !== null) {
    if (m.saveAsActivity && m.whatId.startsWith('005')) {
      return { ...error('INVALID_ID_FIELD', 'SaveAsActivity is not allowed with whatId that is not supported as a task whatId.'), fields: ['whatId', m.whatId] };
    }
    const refused = whatProblem(ctx, m.whatId, m.saveAsActivity);
    if (refused) return error(refused.code, refused.message);
  }
  if (m.orgWideEmailAddressId !== null) {
    if (!m.orgWideEmailAddressId.startsWith('0D2')) return error('INVALID_ID_FIELD', 'Invalid org-wide email address id.');
    // An address among the visible OrgWideEmailAddress rows sends and counts like any send (docs/explanation/design/principles.md).
    const owa = orgStore(ctx).records.get(m.orgWideEmailAddressId);
    if (!owa || owa.deleted || owa.describe.name.toLowerCase() !== 'orgwideemailaddress') return error('INVALID_ID_FIELD', 'Invalid org-wide email address id.');
    if (m.senderDisplayName !== null) throw what('sendEmail with an org-wide email address and a sender display name');
  }
  return null;
}

function send(ctx: NativeContext, list: Value | undefined, allOrNone: boolean): Value {
  if (list === null || list === undefined) throw new ApexException('System.IllegalArgumentException', 'null is not a valid list.');
  const items = ((list as { v: ApexObject }).v.native as { items: Value[] }).items;
  items.forEach((m, i) => {
    if (m === null) throw new ApexException('System.ListException', `DML statement found null SObject at position ${i}`);
  });
  const s = emailState(ctx);
  const results = items.map((m) => ({ errors: [problem(ctx, msg(m))].filter((e): e is ErrorState => e !== null) }) satisfies ResultState);
  const failed = results.findIndex((r) => r.errors.length > 0);
  if (allOrNone && failed >= 0) {
    const e = results[failed]!.errors[0]!;
    throw new ApexException('System.EmailException', `SendEmail failed. First exception on row ${failed}; first error: ${e.code}, ${e.message}: [${(e.detail ?? e.fields).join(', ')}]`);
  }
  // A call that threw before sending is not counted (case messaging/003); the eleventh that did is a LimitException (messaging/006, tests/Tst_Email).
  const n = ++s.counts[s.counts.length - 1]!;
  if (n > MAX_INVOCATIONS) throw new ApexException('System.LimitException', `Too many Email Invocations: ${n}`);
  // A message related to a record leaves its Task and EmailMessage there (case messaging/151).
  items.forEach((item, i) => {
    const m = msg(item);
    if (m.whatId !== null && results[i]!.errors.length === 0) saveEmailActivity(ctx, { whatId: m.whatId, subject: m.subject, to: m.to, cc: m.cc, bcc: m.bcc, plain: m.plainTextBody, html: m.htmlBody });
  });
  return listOf(ctx, 'Messaging.SendEmailResult', results.map((r) => ctx.newObject({ name: 'Messaging.SendEmailResult', args: [] }, r)));
}

export const messagingPlugin = definePlugin({
  name: 'stdlib/messaging',
  register(r) {
    const listSetter = (field: 'to' | 'cc' | 'bcc') => ({
      params: ['List<String>'],
      returns: 'void',
      impl: (_ctx: NativeContext, self: Value, [v]: Value[]) => void (msg(self)[field] = stringList(v)),
    });
    const stringSetter = (field: keyof MessageState, name: string, nullable = false) => ({
      params: ['String'],
      returns: 'void',
      impl: (ctx: NativeContext, self: Value, [v]: Value[]) => void ((msg(self) as unknown as Record<string, string | null>)[field] = nullable && (v === null || v === undefined) ? null : text(ctx, v, name)),
    });
    const idSetter = (field: 'targetObjectId' | 'whatId' | 'orgWideEmailAddressId' | 'templateId', name: string, nullable = false) => ({
      params: ['Id'],
      returns: 'void',
      impl: (ctx: NativeContext, self: Value, [v]: Value[]) => void (msg(self)[field] = nullable && (v === null || v === undefined) ? null : text(ctx, v, name)),
    });
    const boolSetter = (field: 'saveAsActivity' | 'useSignature' | 'bccSender', name: string) => ({
      params: ['Boolean'],
      returns: 'void',
      impl: (ctx: NativeContext, self: Value, [v]: Value[]) => void (msg(self)[field] = flag(ctx, v, name, field)),
    });
    const getter = (returns: string, impl: (ctx: NativeContext, m: MessageState) => Value) => ({ params: [], returns, impl: (ctx: NativeContext, self: Value) => impl(ctx, msg(self)) });

    r.defineClass('SingleEmailMessage', {
      namespace: 'Messaging',
      constructors: [
        {
          params: [],
          impl: (_ctx, self) => {
            self.native = blankMessage();
          },
        },
      ],
      copy: (_ctx, self) => {
        const m = self.native as MessageState;
        return { ...m, to: m.to && [...m.to], cc: m.cc && [...m.cc], bcc: m.bcc && [...m.bcc] };
      },
      instance: {
        // setToAddresses(null) and setSubject(null) leave the field null (case messaging/001); the list is copied.
        setToAddresses: listSetter('to'),
        getToAddresses: getter('List<String>', (ctx, m) => strings(ctx, m.to)),
        setCcAddresses: listSetter('cc'),
        getCcAddresses: getter('List<String>', (ctx, m) => strings(ctx, m.cc)),
        setBccAddresses: listSetter('bcc'),
        getBccAddresses: getter('List<String>', (ctx, m) => strings(ctx, m.bcc)),
        setSubject: stringSetter('subject', 'setSubject', true),
        getSubject: getter('String', (_c, m) => stringOrNull(m.subject)),
        setPlainTextBody: stringSetter('plainTextBody', 'setPlainTextBody', true),
        getPlainTextBody: getter('String', (_c, m) => stringOrNull(m.plainTextBody)),
        setHtmlBody: stringSetter('htmlBody', 'setHtmlBody'),
        getHtmlBody: getter('String', (_c, m) => stringOrNull(m.htmlBody)),
        setReplyTo: stringSetter('replyTo', 'setReplyTo'),
        getReplyTo: getter('String', (_c, m) => stringOrNull(m.replyTo)),
        setSenderDisplayName: stringSetter('senderDisplayName', 'setSenderDisplayName'),
        getSenderDisplayName: getter('String', (_c, m) => stringOrNull(m.senderDisplayName)),
        setCharset: stringSetter('charset', 'setCharset'),
        getCharset: getter('String', (_c, m) => stringOrNull(m.charset)),
        setSaveAsActivity: boolSetter('saveAsActivity', 'setSaveAsActivity'),
        getSaveAsActivity: getter('Boolean', (_c, m) => boolean(m.saveAsActivity)),
        setUseSignature: boolSetter('useSignature', 'setUseSignature'),
        getUseSignature: getter('Boolean', (_c, m) => boolean(m.useSignature)),
        setBccSender: boolSetter('bccSender', 'setBccSender'),
        getBccSender: getter('Boolean', (_c, m) => boolean(m.bccSender)),
        setTreatTargetObjectAsRecipient: { params: ['Boolean'], returns: 'void', impl: (ctx: NativeContext, self: Value, [v]: Value[]) => void (msg(self).treatTargetAsRecipient = flag(ctx, v, 'setTreatTargetObjectAsRecipient', 'treatTargetObjectAsRecipient')) },
        setTargetObjectId: idSetter('targetObjectId', 'setTargetObjectId', true),
        getTargetObjectId: getter('Id', (_c, m) => stringOrNull(m.targetObjectId)),
        setWhatId: idSetter('whatId', 'setWhatId', true),
        getWhatId: getter('Id', (_c, m) => stringOrNull(m.whatId)),
        setOrgWideEmailAddressId: idSetter('orgWideEmailAddressId', 'setOrgWideEmailAddressId', true),
        getOrgWideEmailAddressId: getter('Id', (_c, m) => stringOrNull(m.orgWideEmailAddressId)),
        setTemplateId: idSetter('templateId', 'setTemplateId'),
        getTemplateId: getter('Id', (_c, m) => stringOrNull(m.templateId)),
      },
    });

    const errorOf = (self: Value) => stateOf<ErrorState>(self);
    r.defineClass('SendEmailError', {
      namespace: 'Messaging',
      instance: {
        getMessage: { params: [], returns: 'String', impl: (_c: NativeContext, self: Value) => string(errorOf(self).message) },
        getStatusCode: { params: [], returns: 'StatusCode', impl: (ctx: NativeContext, self: Value) => statusCode(ctx, errorOf(self).code) },
        getFields: { params: [], returns: 'List<String>', impl: (ctx: NativeContext, self: Value) => strings(ctx, errorOf(self).fields) },
        getTargetObjectId: { params: [], returns: 'Id', impl: (_c: NativeContext, self: Value) => stringOrNull(errorOf(self).targetObjectId) },
        toString: {
          params: [],
          returns: 'String',
          impl: (_c: NativeContext, self: Value) => {
            const e = errorOf(self);
            return string(`Messaging.SendEmailError[getMessage=${e.message};getStatusCode=${e.code};getTargetObjectId=${e.targetObjectId ?? 'null'};]`);
          },
        },
      },
    });
    r.defineClass('SendEmailResult', {
      namespace: 'Messaging',
      instance: {
        isSuccess: { params: [], returns: 'Boolean', impl: (_c: NativeContext, self: Value) => boolean(stateOf<ResultState>(self).errors.length === 0) },
        // Recorded in a one-off sandbox send (docs/explanation/design/principles.md); a result with errors is not recorded.
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            if (stateOf<ResultState>(self).errors.length > 0) throw new NotImplementedError('String.valueOf of a SendEmailResult with errors', ctx.loc);
            return string('Messaging.SendEmailResult[getErrors=();isSuccess=true;]');
          },
        },
        getErrors: {
          params: [],
          returns: 'List<Messaging.SendEmailError>',
          impl: (ctx: NativeContext, self: Value) =>
            listOf(ctx, 'Messaging.SendEmailError', stateOf<ResultState>(self).errors.map((e) => ctx.newObject({ name: 'Messaging.SendEmailError', args: [] }, e))),
        },
      },
    });

    r.defineEmailRenderer(renderStoredTemplate);
    r.defineClass('AttachmentRetrievalOption', { namespace: 'Messaging', enumValues: ['NONE', 'METADATA_ONLY', 'METADATA_WITH_BODY'] });
    const idText = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);
    const render = (ctx: NativeContext, t: Value | undefined, who: Value | undefined, what: Value | undefined): Value => {
      const { subject, plainTextBody, htmlBody } = renderStoredTemplate(ctx, idText(t), idText(who), idText(what));
      const state: MessageState = { ...blankMessage(), subject, plainTextBody, htmlBody, templateId: idText(t), targetObjectId: idText(who), whatId: idText(what) };
      return ctx.newObject({ name: 'Messaging.SingleEmailMessage', args: [] }, state);
    };

    r.defineClass('Messaging', {
      namespace: 'System',
      statics: {
        sendEmail: [
          { params: ['List<Messaging.SingleEmailMessage>'], returns: 'List<Messaging.SendEmailResult>', impl: (ctx, [list]) => send(ctx, list, true) },
          {
            params: ['List<Messaging.SingleEmailMessage>', 'Boolean'],
            returns: 'List<Messaging.SendEmailResult>',
            impl: (ctx, [list, all]) => {
              if (all?.t !== 'Boolean') throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
              return send(ctx, list, all.v);
            },
          },
        ],
        // The template rendered for a who and a what (case tests/Tst_RenderTemplate); the message carries the three ids and no recipient.
        renderStoredEmailTemplate: [
          { params: ['Id', 'Id', 'Id'], returns: 'Messaging.SingleEmailMessage', impl: (ctx, [t, who, what]) => render(ctx, t, who, what) },
          {
            params: ['Id', 'Id', 'Id', 'Messaging.AttachmentRetrievalOption'],
            returns: 'Messaging.SingleEmailMessage',
            impl: (ctx, [t, who, what, option]) => {
              if (option === null || option === undefined) throw new NotImplementedError('Messaging.renderStoredEmailTemplate(null attachment option)', ctx.loc);
              return render(ctx, t, who, what);
            },
          },
        ],
        // What is reserved adds up and must stay within the single emails the org has left; a negative number gives some back (cases messaging/004, 125).
        reserveSingleEmailCapacity: {
          params: ['Integer'],
          returns: 'void',
          impl: (ctx, [n]) => {
            if (n === null || n === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            if (n.t !== 'Integer') throw new Error(`expected an Integer argument, got ${n.t}`);
            const s = emailState(ctx);
            if (s.reserved + n.v > orgLimitOf('SingleEmail')) throw new ApexException('System.HandledException', 'The daily limit for the org would be exceeded by this request');
            s.reserved += n.v;
          },
        },
      },
    });

    r.defineClass('Limits', {
      namespace: 'System',
      statics: {
        getEmailInvocations: { params: [], returns: 'Integer', impl: (ctx) => integer(emailState(ctx).counts.at(-1)!) },
        getLimitEmailInvocations: { params: [], returns: 'Integer', impl: () => integer(MAX_INVOCATIONS) },
      },
    });
  },
});
