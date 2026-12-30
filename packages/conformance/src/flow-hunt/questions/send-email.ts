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

const action = (version: string, inputs: readonly object[]) => ({ actionCalls: [{ name: 'S', actionName: 'emailSimple', actionType: 'emailSimple', versionString: version, connector: 'After', faultConnector: 'Fault', inputParameters: inputs }] });
const base = (version: keyof typeof versions) => [...versions[version], { name: 'emailSubject', value: 's' }, { name: 'emailBody', value: 'a' }];
const tail = [v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), FAULT()];
const run = { run: go('', 'vOut,vMsg', '', COUNT) };
for (const version of ['1.0.1', '3.0.1'] as const) {
  for (const name of ['ccRecipientAddressList', 'ccRecipientAddressCollection', 'bccRecipientAddressList', 'bccRecipientAddressCollection', 'addThreadingTokenToBody', 'addThreadingTokenToSubject', 'useLineBreaks'])
    ask(203, `${name}_bare_${version[0]}`, [...tail, start('S'), action(version, [...base(version), { name }])], run);
  ask(203, `all_bare_${version[0]}`, [...tail, start('S'), action(version, [...base(version), { name: 'ccRecipientAddressList' }, { name: 'bccRecipientAddressList' }, { name: 'useLineBreaks', value: true }, { name: 'addThreadingTokenToBody' }])], run);
  ask(203, `cc_and_bcc_${version[0]}`, [v('vCc', 'String'), v('vBcc', 'String'), ...tail, start('S'), action(version, [...base(version), { name: 'ccRecipientAddressList', value: ref('vCc') }, { name: 'bccRecipientAddressList', value: ref('vBcc') }])], {
    right: go("'vCc' => 'cc@example.com', 'vBcc' => 'bcc@example.com'", 'vOut,vMsg', '', COUNT), emptyText: go("'vCc' => '', 'vBcc' => ''", 'vOut,vMsg', '', COUNT), semicolons: go("'vCc' => 'cc@example.com;cc2@example.com'", 'vOut,vMsg', '', COUNT), spaced: go("'vCc' => ' cc@example.com , cc2@example.com ,'", 'vOut,vMsg', '', COUNT), sixteen: go("'vCc' => 'a1@example.com,a2@example.com,a3@example.com,a4@example.com,a5@example.com,a6@example.com', 'vBcc' => 'b1@example.com'", 'vOut,vMsg', '', COUNT),
  });
  ask(203, `lines_${version[0]}`, [v('vBody', 'String'), v('vYes', 'Boolean'), ...tail, start('S'), action(version, [...versions[version], { name: 'emailSubject', value: 's' }, { name: 'emailBody', value: ref('vBody') }, { name: 'useLineBreaks', value: ref('vYes') }, { name: 'logEmailOnSend', value: true }, { name: 'ccRecipientAddressList', value: 'cc@example.com' }])], {
    on: go("'vBody' => 'one\\ntwo <b>', 'vYes' => true", 'vOut,vMsg', '', `${COUNT} for (EmailMessage m : [SELECT ToAddress, CcAddress, TextBody, HtmlBody FROM EmailMessage]) Hq_T.say(m.ToAddress + '|' + m.CcAddress + '|' + m.TextBody + '|' + m.HtmlBody);`),
    off: go("'vBody' => 'one\\ntwo <b>', 'vYes' => false", 'vOut,vMsg', '', `${COUNT} for (EmailMessage m : [SELECT ToAddress, CcAddress, TextBody, HtmlBody FROM EmailMessage]) Hq_T.say(m.ToAddress + '|' + m.CcAddress + '|' + m.TextBody + '|' + m.HtmlBody);`),
  });
}
const template = "EmailTemplate t = new EmailTemplate(Name = 'Hq_Log', DeveloperName = 'Hq_Log', TemplateType = 'text', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'S {!Account.Name}{!Contact.LastName}', Body = 'B {!Account.Name} {!Contact.FirstName}'); System.runAs(new User(Id = UserInfo.getUserId())) { insert t; } Account a = new Account(Name = 'acme'); insert a; Contact c = new Contact(LastName = 'kit', Email = 'kit@example.com', AccountId = a.Id); insert c;";
const messages = "Hq_T.say('emails ' + Limits.getEmailInvocations()); for (EmailMessage m : [SELECT Subject, ToAddress, TextBody, RelatedToId, EmailTemplateId FROM EmailMessage]) Hq_T.say(m.Subject + '|' + m.ToAddress + '|' + m.TextBody + '|' + (m.RelatedToId == a.Id ? 'account' : String.valueOf(m.RelatedToId)) + '|' + (m.EmailTemplateId == t.Id)); for (Task k : [SELECT Subject, WhoId, WhatId FROM Task]) Hq_T.say('task ' + k.Subject + ' who ' + (k.WhoId == c.Id) + ' what ' + (k.WhatId == a.Id));";
const templated = (inputs: string) => go(inputs, 'vOut,vMsg', template, messages);
const to = { '1.0.1': { name: 'emailAddresses', value: ref('vTo') }, '3.0.1': { name: 'recipientAddresses', value: { collectionElements: [{ elementReference: 'vTo' }] } } };
const logInputs = (address: object, extra: readonly string[]) => [address, { name: 'useEmailTemplate', value: true }, { name: 'emailTemplateId', value: ref('vTemplate') }, { name: 'logEmailOnSend', value: true }, ...extra.map((name) => ({ name, value: ref(name === 'relatedRecordId' ? 'vRelated' : 'vWho') }))];
for (const version of ['1.0.1', '3.0.1'] as const)
  for (const [n, extra] of [['address', []], ['address_related', ['relatedRecordId']], ['address_recipient', ['recipientId']], ['address_both', ['recipientId', 'relatedRecordId']]] as const) {
    const vars = [v('vTo', 'String'), v('vTemplate', 'String'), v('vRelated', 'String'), v('vWho', 'String')];
    const given = "'vTemplate' => t.Id, 'vRelated' => a.Id, 'vWho' => c.Id";
    ask(203, `template_${n}_${version[0]}`, [...vars, ...tail, start('S'), action(version, logInputs(to[version], extra))], {
      right: templated(`${given}, 'vTo' => 'to@example.com'`), wrong: templated(`${given}, 'vTo' => 'nope'`), none: templated(given), emptyText: templated(`${given}, 'vTo' => ''`), two: templated(`${given}, 'vTo' => 'to@example.com,to2@example.com'`),
      wrongTemplate: templated("'vTemplate' => '00X000000000001AAA', 'vRelated' => a.Id, 'vWho' => c.Id, 'vTo' => 'to@example.com'"), noTemplate: templated("'vRelated' => a.Id, 'vWho' => c.Id, 'vTo' => 'to@example.com'"),
    });
  }
ask(203, 'template_no_address_input', [v('vTemplate', 'String'), v('vWho', 'String'), ...tail, start('S'), action('1.0.1', logInputs({ name: 'emailAddresses' }, ['recipientId']))], { right: templated("'vTemplate' => t.Id, 'vWho' => c.Id") });
