// Email: Messaging.SingleEmailMessage, Messaging.sendEmail and its limits; nothing is delivered (cases messaging/*, tests/Tst_Email).
import { programOf } from '@napex/apex-model/host';
import { orgRun, saveHost } from '../apex-host/index.ts';
import { statusCode } from '../database/database-results.ts';
import {
  ApexException,
  NotImplementedError,
  boolean,
  defineNativeClasses,
  integer,
  string,
  stringOrNull,
  nativeState as stateOf,
  
  type NativeContext,
  type Value,
  stringIn,
} from '@napex/apex-model';
import { MAX_EMAIL_INVOCATIONS, renderStoredTemplate, reserveEmailCapacity, sendEmail, type Email, type EmailError } from '@napex/org/saving';
import { emailInvocations } from '@napex/org/records';
import { emailFiles } from './file-attachment.ts';

interface MessageState extends Omit<Email, 'files'> {
  files: Value;
  rendered?: true;
  replyTo: string | null;
  charset: string | null;
  useSignature: boolean;
  bccSender: boolean;
}

const blankMessage = (): MessageState => ({
  to: null, cc: null, bcc: null, subject: null, plainTextBody: null, htmlBody: null, replyTo: null, senderDisplayName: null, charset: null,
  saveAsActivity: true, useSignature: true, bccSender: false, targetObjectId: null, treatTargetAsRecipient: true, whatId: null, orgWideEmailAddressId: null, templateId: null, files: null,
});

interface ResultState {
  errors: EmailError[];
}

const textLength = ({ subject, plainTextBody, htmlBody }: MessageState): number => [subject, plainTextBody, htmlBody].reduce((sum, text) => sum + (text?.length ?? 0), 0);

const msg = (self: Value) => stateOf<MessageState>(self);
function filesOf(ctx: NativeContext, m: MessageState): Value {
  if (m.rendered && m.files === null) throw new NotImplementedError('the file attachments of a rendered email template', ctx.loc);
  return m.files;
}
const strings = (ctx: NativeContext, xs: (string | null)[] | null): Value => (xs === null ? null : ctx.listOf('String', xs.map(stringOrNull)));

function stringList(ctx: NativeContext, v: Value | undefined): (string | null)[] | null {
  if (v === null || v === undefined) return null;
  return (ctx.items(v) ?? []).map((x) => (x?.t === 'String' ? x.v : null));
}
function text(ctx: NativeContext, v: Value | undefined, what: string): string {
  if (v?.t !== 'String') throw new NotImplementedError(`${what}(null)`, ctx.loc);
  return v.v;
}
function flag(ctx: NativeContext, v: Value | undefined, what: string, property: string): boolean {
  if (v?.t !== 'Boolean') {
    if (property === 'saveAsActivity') throw new ApexException('System.NullPointerException', 'Cannot set property saveAsActivity to NULL');
    throw new NotImplementedError(`${what}(null)`, ctx.loc);
  }
  return v.v;
}

function send(ctx: NativeContext, list: Value | undefined, allOrNone: boolean): Value {
  if (list === null || list === undefined) throw new ApexException('System.IllegalArgumentException', 'null is not a valid list.');
  const items = ctx.items(list)!;
  items.forEach((m, i) => {
    if (m === null) throw new ApexException('System.ListException', `DML statement found null SObject at position ${i}`);
  });
  const results = sendEmail(saveHost(ctx), items.map((m) => ({ ...msg(m), files: emailFiles(ctx, msg(m).files) })), allOrNone);
  return ctx.listOf('Messaging.SendEmailResult', results.map((errors) => ctx.newObject({ name: 'Messaging.SendEmailResult', args: [] }, { errors } satisfies ResultState)));
}

export const messagingClasses = defineNativeClasses({
  name: 'apex-classes/messaging',
  register(r) {
    const listSetter = (field: 'to' | 'cc' | 'bcc') => ({
      params: ['List<String>'],
      returns: 'void',
      impl: (ctx: NativeContext, self: Value, [v]: Value[]) => void (msg(self)[field] = stringList(ctx, v)),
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

    r.defineClass('Email', { namespace: 'Messaging', notConstructible: true });
    r.defineClass('SingleEmailMessage', {
      heapSize: (self) => textLength(self.native as MessageState),
      namespace: 'Messaging',
      constructors: [
        {
          params: [],
          impl: (_ctx, self) => {
            self.native = blankMessage();
          },
        },
      ],
      superclass: 'Messaging.Email',
      getters: { fileAttachments: { type: 'List<Messaging.EmailFileAttachment>', get: (self, ctx) => filesOf(ctx, self.native as MessageState) } },
      copy: (ctx, self) => {
        const m = self.native as MessageState;
        if (m.files !== null) throw new NotImplementedError('clone of a SingleEmailMessage with file attachments', ctx.loc);
        return { ...m, to: m.to && [...m.to], cc: m.cc && [...m.cc], bcc: m.bcc && [...m.bcc] };
      },
      instance: {
        setToAddresses: listSetter('to'),
        getToAddresses: getter('List<String>', (ctx, m) => strings(ctx, m.to)),
        setCcAddresses: listSetter('cc'),
        getCcAddresses: getter('List<String>', (ctx, m) => strings(ctx, m.cc)),
        setBccAddresses: listSetter('bcc'),
        getBccAddresses: getter('List<String>', (ctx, m) => strings(ctx, m.bcc)),
        setFileAttachments: {
          params: ['List<Messaging.EmailFileAttachment>'],
          returns: 'void',
          impl: (ctx: NativeContext, self: Value, [v]: Value[]) => void (msg(self).files = v === null || v === undefined ? null : ctx.listOf('Messaging.EmailFileAttachment', [...ctx.items(v)!])),
        },
        getFileAttachments: getter('List<Messaging.EmailFileAttachment>', filesOf),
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

    const errorOf = (self: Value) => stateOf<EmailError>(self);
    r.defineClass('SendEmailError', {
      namespace: 'Messaging',
      instance: {
        getMessage: { params: [], returns: 'String', impl: (_c: NativeContext, self: Value) => string(errorOf(self).message) },
        getStatusCode: { params: [], returns: 'StatusCode', impl: (ctx: NativeContext, self: Value) => statusCode(ctx, errorOf(self).code) },
        getFields: { params: [], returns: 'List<String>', impl: (ctx: NativeContext, self: Value) => strings(ctx, errorOf(self).fields) },
        getTargetObjectId: { params: [], returns: 'Id', answersString: true, impl: (_c: NativeContext, self: Value) => stringOrNull(errorOf(self).targetObjectId) },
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
            ctx.listOf('Messaging.SendEmailError', stateOf<ResultState>(self).errors.map((e) => ctx.newObject({ name: 'Messaging.SendEmailError', args: [] }, e))),
        },
      },
    });

    r.defineEmailRenderer((ctx, template, who, what) => renderStoredTemplate(saveHost(ctx), template, who, what));
    r.defineClass('AttachmentRetrievalOption', { namespace: 'Messaging', enumValues: ['NONE', 'METADATA_ONLY', 'METADATA_WITH_BODY'] });
    const render = (ctx: NativeContext, t: Value | undefined, who: Value | undefined, what: Value | undefined): Value => {
      const { subject, plainTextBody, htmlBody } = programOf(ctx).renderEmailTemplate(stringIn(t), stringIn(who), stringIn(what));
      const state: MessageState = { ...blankMessage(), subject, plainTextBody, htmlBody, templateId: stringIn(t), targetObjectId: stringIn(who), whatId: stringIn(what), rendered: true };
      return ctx.newObject({ name: 'Messaging.SingleEmailMessage', args: [] }, state);
    };

    r.defineClass('Messaging', {
      namespace: 'System',
      statics: {
        sendEmail: [
          { params: ['List<Messaging.Email>'], returns: 'List<Messaging.SendEmailResult>', impl: (ctx, [list]) => send(ctx, list, true) },
          {
            params: ['List<Messaging.Email>', 'Boolean'],
            returns: 'List<Messaging.SendEmailResult>',
            impl: (ctx, [list, all]) => {
              if (all?.t !== 'Boolean') throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
              return send(ctx, list, all.v);
            },
          },
        ],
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
        reserveSingleEmailCapacity: {
          params: ['Integer'],
          returns: 'void',
          impl: (ctx, [n]) => {
            if (n === null || n === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            if (n.t !== 'Integer') throw new Error(`expected an Integer argument, got ${n.t}`);
            reserveEmailCapacity(orgRun(ctx), n.v);
          },
        },
      },
    });

    r.defineClass('Limits', {
      namespace: 'System',
      statics: {
        getEmailInvocations: { params: [], returns: 'Integer', impl: (ctx) => integer(emailInvocations(orgRun(ctx))) },
        getLimitEmailInvocations: { params: [], returns: 'Integer', impl: () => integer(MAX_EMAIL_INVOCATIONS) },
      },
    });
  },
});
