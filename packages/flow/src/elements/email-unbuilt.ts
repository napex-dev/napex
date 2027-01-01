// Flow runner: what of Send Email is not built, as conditions on its inputs that `napex gaps` asks of the definition and a run asks of its values.

import { feature, platformName, type Feature, type Value } from '@napex/apex-model';

export interface SendInputs {
  gives(name: string): boolean;
  knows(name: string): boolean;
  value(name: string): Value;
  isList(name: string): boolean;
  listed(): Value[] | undefined;
}

export type Unbuilt = (inputs: SendInputs) => Feature | undefined;

const BUILT = new Set([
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
export const COPIES = ['ccRecipientAddressList', 'bccRecipientAddressList'];
const SENDERS = new Set(['CurrentUser', 'OrgWideEmailAddress']);

export const isBlank = (v: Value | undefined): boolean => v === null || v === undefined || (v.t === 'String' && v.v.trim() === '');

const isOff = (v: Value): boolean => v === null || (v.t === 'Boolean' && !v.v);

export const textOf = (v: Value | undefined): string => (v?.t === 'String' ? v.v : '');

export const listedIn = (v: Value | undefined): string[] => textOf(v).split(',').map((entry) => entry.trim()).filter(Boolean);

export const isTrue = (v: Value | undefined): boolean => (v?.t === 'Boolean' && v.v) || (v?.t === 'String' && v.v === 'True');

export const idOf = (v: Value | undefined): string | null => (v?.t === 'String' && v.v !== '' ? v.v : null);

const isNot = (inputs: SendInputs, name: string, holds: (v: Value) => boolean): boolean => inputs.knows(name) && !holds(inputs.value(name));

const logs = (what: string): Feature => feature`Send Email that logs ${platformName(what)}`;

export const NO_TEXT = logs('an email without a subject or a body');

const otherInput = (name: string): Unbuilt => (inputs) => (BUILT.has(name) || (THREADING.has(name) && !isNot(inputs, name, isOff)) ? undefined : feature`Send Email with the input ${platformName(name)}`);

const copiesAsCollection = (name: string): Unbuilt => (inputs) => (inputs.isList(name) ? feature`Send Email with ${platformName(name)} as a collection` : undefined);

export const unbuiltInputs = (names: string[]): Unbuilt[] => [...names.map(otherInput), ...COPIES.map(copiesAsCollection)];

export const templateWithoutUse: Unbuilt = (inputs) => (inputs.gives('emailTemplateId') && (!inputs.gives('useEmailTemplate') || isNot(inputs, 'useEmailTemplate', isTrue)) ? feature`Send Email with a template without useEmailTemplate` : undefined);

const isTemplated = (inputs: SendInputs): boolean => inputs.gives('emailTemplateId') || !inputs.knows('useEmailTemplate') || isTrue(inputs.value('useEmailTemplate'));

const noOtherAddress = (inputs: SendInputs): boolean =>
  inputs.knows('emailAddresses') && isBlank(inputs.value('emailAddresses')) && inputs.knows('ccRecipientAddressList') && !listedIn(inputs.value('ccRecipientAddressList')).length && inputs.listed()?.every(isBlank) === true;

export const bccAlone: Unbuilt = (inputs) => (noOtherAddress(inputs) && listedIn(inputs.value('bccRecipientAddressList')).length ? feature`Send Email to a BCC address alone` : undefined);

export const noAddress: Unbuilt = (inputs) =>
  noOtherAddress(inputs) && inputs.knows('bccRecipientAddressList') && !listedIn(inputs.value('bccRecipientAddressList')).length && !inputs.gives('recipientAddresses') && inputs.knows('recipientId') && idOf(inputs.value('recipientId')) === null
    ? feature`Send Email without an address`
    : undefined;

export const otherSender: Unbuilt = (inputs) => {
  if (!inputs.gives('senderType') || !isNot(inputs, 'senderType', (v) => SENDERS.has(textOf(v)))) return undefined;
  const sender = inputs.value('senderType');
  return feature`Send Email with the sender ${sender?.t === 'String' ? sender.v : platformName('null')}`;
};

const loggedFromOtherSender: Unbuilt = (inputs) => (otherSender(inputs) === undefined ? undefined : logs('an email from another sender'));

const loggedToCollection: Unbuilt = (inputs) => (inputs.gives('recipientAddresses') && !inputs.isList('recipientAddresses') ? logs('an email to a collection of addresses') : undefined);

export const unbuiltLogging = [loggedFromOtherSender, loggedToCollection];

const templateOff: Unbuilt = (inputs) => (inputs.gives('useEmailTemplate') && isNot(inputs, 'useEmailTemplate', isTrue) ? logs('a template with useEmailTemplate off') : undefined);

const templateWithOwnText: Unbuilt = (inputs) => (inputs.gives('emailSubject') || inputs.gives('emailBody') ? logs('a template with a subject or a body of its own') : undefined);

export const unbuiltTemplated = [templateOff, templateWithOwnText];

const noText: Unbuilt = (inputs) => {
  const lacks = (name: string) => !inputs.gives(name) || (inputs.knows(name) && (inputs.value(name)?.t !== 'String' || isBlank(inputs.value(name))));
  return lacks('emailSubject') || !inputs.gives('emailBody') || (lacks('emailBody') && isNot(inputs, 'sendRichBody', isTrue)) ? NO_TEXT : undefined;
};

const noRecipient: Unbuilt = (inputs) =>
  inputs.knows('emailAddresses') && isBlank(inputs.value('emailAddresses')) && inputs.listed()?.every(isBlank) === true && inputs.knows('recipientId') && idOf(inputs.value('recipientId')) === null ? logs('an email without a recipient') : undefined;

export const unbuiltWritten = [noText, noRecipient];

export function unbuiltOfDefinition(inputs: SendInputs, names: string[]): Feature[] {
  const rules = unbuiltInputs(names);
  if (isTrue(inputs.value('logEmailOnSend'))) rules.push(...unbuiltLogging, ...(isTemplated(inputs) ? unbuiltTemplated : unbuiltWritten));
  else if (inputs.knows('logEmailOnSend')) {
    if (!isTemplated(inputs)) rules.push(bccAlone, noAddress);
    rules.push(templateWithoutUse, otherSender);
  }
  return rules.flatMap((rule) => rule(inputs) ?? []);
}
