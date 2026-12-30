// The inputs of Send Email (#203).
import { FAULT, ask, assign, item, list, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const COUNT = "Hq_T.say('emails ' + Limits.getEmailInvocations());";
const mailRuns = (good: string, wrong: string) => ({
  right: go(`'vX' => ${good}`, 'vOut,vMsg', '', COUNT),
  wrong: go(`'vX' => ${wrong}`, 'vOut,vMsg', '', COUNT),
  nothing: go('', 'vOut,vMsg', '', COUNT),
});
const send = (versionString: string, to: readonly object[], input: string) => ({ actionCalls: [{ name: 'S', actionName: 'emailSimple', actionType: 'emailSimple', versionString, connector: 'After', faultConnector: 'Fault', inputParameters: [...to, { name: 'emailSubject', value: 's' }, { name: 'emailBody', value: 'a' }, { name: input, value: ref('vX') }] }] });
const versions = {
  '1.0.1': [{ name: 'emailAddresses', value: 'to@example.com' }],
  '3.0.1': [{ name: 'recipientAddresses', value: { collectionElements: [{ stringValue: 'to@example.com' }] } }, { name: 'composeEmailContent', value: true }],
};
const listOf = (address: string) => `new List<String>{'${address}'}`;
for (const [input, kind, good, wrong] of [
  ['ccRecipientAddressList', 'text', "'cc@example.com,cc2@example.com'", "'nope'"],
  ['ccRecipientAddressCollection', 'list', listOf('cc@example.com'), listOf('nope')],
  ['bccRecipientAddressList', 'text', "'bcc@example.com,bcc2@example.com'", "'nope'"],
  ['bccRecipientAddressCollection', 'list', listOf('bcc@example.com'), listOf('nope')],
  ['emailAddressesArray', 'list', listOf('to2@example.com'), listOf('nope')],
  ['useLineBreaks', 'yes', 'true', 'false'],
  ['sendRichBody', 'yes', 'true', 'false'],
  ['addThreadingTokenToBody', 'yes', 'true', 'false'],
  ['addThreadingTokenToSubject', 'yes', 'true', 'false'],
  ['relatedRecordId', 'text', 'UserInfo.getUserId()', "'nope'"],
  ['senderType', 'text', "'CurrentUser'", "'nope'"],
  ['attachmentId', 'text', "''", "'nope'"],
  ['ccRecipientAddresses', 'list', listOf('cc@example.com'), listOf('nope')],
  ['replyToEmail', 'text', "'r@example.com'", "'nope'"],
] as const)
  for (const [version, to] of Object.entries(versions))
    ask(203, `${input}_${kind}_${version[0]}`, [kind === 'list' ? list('vX', 'String') : v('vX', kind === 'yes' ? 'Boolean' : 'String'), v('vOut', 'String'), v('vMsg', 'String'), start('S'), send(version, to, input), assign('After', [item('vOut', 'after')]), FAULT()], mailRuns(good, wrong));
