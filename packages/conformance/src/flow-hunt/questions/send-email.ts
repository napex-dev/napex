// The inputs of Send Email (#203).
import { FAULT, ask, assign, item, list, on, ref, start, v } from '../ask.ts';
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

const records = "Account a = new Account(Name = 'umbra'); insert a; Contact c = new Contact(LastName = 'vole', FirstName = 'Ada', Email = 'vole@example.org', AccountId = a.Id); insert c; Contact bare = new Contact(LastName = 'mute', AccountId = a.Id); insert bare; Lead l = new Lead(LastName = 'wren', Company = 'quill', Email = 'wren@example.org'); insert l; Opportunity o = new Opportunity(Name = 'deal', AccountId = a.Id, StageName = 'Prospecting', CloseDate = Date.newInstance(2027, 1, 5)); insert o;";
const templates = "EmailTemplate t = new EmailTemplate(Name = 'Hq_Two', DeveloperName = 'Hq_Two', TemplateType = 'text', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Hej {!Contact.LastName}{!Lead.LastName}', Body = 'Line {!Account.Name}\\n\\n  End {!Opportunity.Name}\\n'); EmailTemplate h = new EmailTemplate(Name = 'Hq_Html', DeveloperName = 'Hq_Html', TemplateType = 'custom', FolderId = UserInfo.getUserId(), IsActive = true, Subject = 'Page {!Contact.LastName}', Body = 'Plain {!Contact.LastName}  ', HtmlValue = '<p>Rich {!Contact.LastName}</p>'); System.runAs(new User(Id = UserInfo.getUserId())) { insert new List<EmailTemplate>{t, h}; }";
const flat = "(m.HtmlBody == null ? 'null' : m.HtmlBody.replaceAll('<img [^>]*>', '<img>'))";
const left203 = `Hq_T.say('emails ' + Limits.getEmailInvocations()); for (EmailMessage m : [SELECT Id, Subject, ToAddress, CcAddress, BccAddress, TextBody, HtmlBody, RelatedToId, EmailTemplateId FROM EmailMessage]) { Hq_T.say(JSON.serialize(new List<Object>{m.Subject, m.ToAddress, m.CcAddress, m.BccAddress, m.TextBody, ${flat}, m.RelatedToId == null ? 'null' : m.RelatedToId == a.Id ? 'account' : m.RelatedToId == o.Id ? 'opportunity' : 'other', m.EmailTemplateId == null ? 'null' : 'template'})); for (EmailMessageRelation r : [SELECT RelationType, RelationId, RelationAddress, RelationObjectType FROM EmailMessageRelation WHERE EmailMessageId = :m.Id AND RelationType != 'FromAddress' ORDER BY RelationType, RelationAddress]) Hq_T.say('relation ' + r.RelationType + '|' + r.RelationAddress + '|' + r.RelationObjectType + '|' + (r.RelationId == null ? 'null' : r.RelationId == c.Id ? 'contact' : r.RelationId == bare.Id ? 'bare' : r.RelationId == l.Id ? 'lead' : 'other')); } for (Task k : [SELECT Subject, Description, WhoId, WhatId FROM Task]) Hq_T.say(JSON.serialize(new List<Object>{k.Subject, k.Description, k.WhoId == null ? 'null' : k.WhoId == c.Id ? 'contact' : k.WhoId == l.Id ? 'lead' : k.WhoId == bare.Id ? 'bare' : 'other', k.WhatId == null ? 'null' : k.WhatId == a.Id ? 'account' : k.WhatId == o.Id ? 'opportunity' : 'other'}));`;
const stored = (inputs: string) => go(inputs, 'vOut,vMsg', `${records} ${templates}`, left203);

const read = (name: string, of: string) => ({ name, value: ref(of) });
const said = { name: 'logEmailOnSend', value: true };
const texts = (...names: string[]) => names.map((name) => v(name, 'String'));
const rich = [read('emailSubject', 'vSub'), read('emailBody', 'vBody'), read('relatedRecordId', 'vRelated'), said];
const richVars = [...texts('vTo', 'vSub', 'vBody', 'vRelated'), v('vRich', 'Boolean'), v('vLines', 'Boolean')];
const richRun = (body: string, more = '', to = "'zeta@example.org'", flags = "'vRich' => true, 'vLines' => true") => stored(`'vSub' => 'Ny <b> & sag', 'vBody' => ${body}, 'vRelated' => a.Id${to && `, 'vTo' => ${to}`}${flags && `, ${flags}`}${more}`);
const page = "'<p>Hi <b>you</b></p>\\n<br>bye &amp; &lt;more&gt;'";
const plain = "'one\\ntwo\\n\\nthree'";
ask(203, 'rich_1', [...richVars, ...tail, start('S'), action('1.0.1', [read('emailAddresses', 'vTo'), { name: 'composeEmailContent', value: { stringValue: 'True' } }, ...rich, read('sendRichBody', 'vRich'), read('useLineBreaks', 'vLines'), { name: 'ccRecipientAddressList' }, { name: 'bccRecipientAddressList' }, { name: 'addThreadingTokenToBody' }])], {
  page: richRun(page), plain: richRun(plain), spaces: richRun("'  a    b  \\n\\n\\n\\nc  '"), bare: richRun("'x < y & z > w \"q\" \\'r\\''"),
  blocks: richRun("'<div>d1</div><div>d2</div><ul><li>l1</li><li>l2</li></ul><h1>head</h1><table><tr><td>c1</td><td>c2</td></tr></table>'"),
  link: richRun("'<span style=\"color: red\">s</span> <a href=\"https://example.org/p\">go</a><br/>x<br />y'"),
  whole: richRun("'<html><head><style>p {color: red}</style></head><body><p>w</p></body></html>'"),
  crlf: richRun("'a\\r\\nb<br>\\r\\nc'"),
  off: richRun(page, '', "'zeta@example.org'", "'vRich' => false, 'vLines' => true"),
  unsaid: richRun(page, '', "'zeta@example.org'", "'vLines' => true"),
  noLines: richRun(plain, '', "'zeta@example.org'", "'vRich' => true, 'vLines' => false"),
  noLinesPage: richRun(page, '', "'zeta@example.org'", "'vRich' => true, 'vLines' => false"),
  linesUnsaid: richRun(plain, '', "'zeta@example.org'", "'vRich' => true"),
  noBody: richRun("''"), spaceBody: richRun("' '"), wrongTo: richRun(plain, '', "'nope'"), noTo: richRun(plain, '', ''),
  wrongRelated: richRun(plain, '', "'zeta@example.org'", "'vRich' => true, 'vRelated' => 'nope'"),
});
ask(203, 'rich_3', [...richVars, ...tail, start('S'), action('3.0.1', [{ name: 'recipientAddresses', value: { collectionElements: [{ elementReference: 'vTo' }] } }, { name: 'composeEmailContent', value: true }, ...rich, { name: 'sendRichBody', value: true }])], {
  page: richRun(page), plain: richRun(plain), noBody: richRun("''"),
});
ask(203, 'rich_sender', [...richVars, ...tail, start('S'), action('1.0.1', [read('emailAddresses', 'vTo'), ...rich, { name: 'sendRichBody', value: true }, { name: 'senderType', value: 'OrgWideEmailAddress' }, { name: 'senderAddress', value: 'absent@example.org' }])], {
  absent: richRun(plain),
});

const copies = [...texts('vTo', 'vCc', 'vBcc', 'vRelated', 'vWho'), ...tail, start('S')];
const copied = (inputs: string) => stored(`'vRelated' => a.Id${inputs && `, ${inputs}`}`);
const to203 = "'vTo' => 'zeta@example.org'";
const copyInputs = [read('emailAddresses', 'vTo'), { name: 'emailSubject', value: 'Kopi' }, { name: 'emailBody', value: 'tekst' }, read('ccRecipientAddressList', 'vCc'), read('bccRecipientAddressList', 'vBcc'), read('relatedRecordId', 'vRelated'), said];
ask(203, 'copies_logged', [...copies, action('1.0.1', copyInputs)], {
  right: copied(`${to203}, 'vCc' => 'cecil@example.org', 'vBcc' => 'boris@example.org'`), spaced: copied(`${to203}, 'vCc' => ' cecil@example.org ,', 'vBcc' => ', boris@example.org '`),
  several: copied(`${to203}, 'vCc' => 'dora@example.org,cecil@example.org,anna@example.org'`), wrongCc: copied(`${to203}, 'vCc' => 'nope', 'vBcc' => 'boris@example.org'`), wrongBcc: copied(`${to203}, 'vBcc' => 'nope'`),
  semicolon: copied(`${to203}, 'vCc' => 'cecil@example.org;dora@example.org'`), empty: copied(`${to203}, 'vCc' => '', 'vBcc' => ''`), none: copied(to203), sameAsTo: copied(`${to203}, 'vCc' => 'zeta@example.org'`),
});
ask(203, 'copies_recipient', [...copies, action('1.0.1', [{ name: 'emailSubject', value: 'Kopi' }, { name: 'emailBody', value: 'tekst' }, read('ccRecipientAddressList', 'vCc'), read('recipientId', 'vWho'), said])], {
  right: copied("'vWho' => c.Id, 'vCc' => 'cecil@example.org'"), lead: stored("'vWho' => l.Id, 'vCc' => 'cecil@example.org'"), wrong: copied("'vWho' => c.Id, 'vCc' => 'nope'"),
});

const logged203 = (template: object) => [read('emailAddresses', 'vTo'), template, read('recipientId', 'vWho'), read('relatedRecordId', 'vRelated'), said];
ask(203, 'sends_template', [...texts('vTo', 'vTemplate', 'vRelated', 'vWho'), ...tail, start('S'), action('1.0.1', [...logged203(read('emailTemplateId', 'vTemplate')), { name: 'useEmailTemplate', value: { stringValue: 'True' } }, { name: 'senderType', value: 'CurrentUser' }, { name: 'addThreadingTokenToBody' }])], {
  contact: stored(`'vTemplate' => t.Id, 'vWho' => c.Id, 'vRelated' => a.Id, ${to203}`), opportunity: stored(`'vTemplate' => t.Id, 'vWho' => c.Id, 'vRelated' => o.Id, 'vTo' => 'abe@example.org'`),
  lead: stored(`'vTemplate' => t.Id, 'vWho' => l.Id, ${to203}`), mixed: stored("'vTemplate' => t.Id, 'vWho' => c.Id, 'vTo' => 'nope,zeta@example.org'"),
  spaced: stored("'vTemplate' => t.Id, 'vWho' => c.Id, 'vTo' => ' zeta@example.org ,'"), semicolon: stored("'vTemplate' => t.Id, 'vWho' => c.Id, 'vTo' => 'abe@example.org;zeta@example.org'"),
  same: stored("'vTemplate' => t.Id, 'vWho' => c.Id, 'vTo' => 'vole@example.org'"), mute: stored(`'vTemplate' => t.Id, 'vWho' => bare.Id, ${to203}`),
  wrongWho: stored(`'vTemplate' => t.Id, 'vWho' => 'nope', ${to203}`), html: stored(`'vTemplate' => h.Id, 'vWho' => c.Id, ${to203}`), htmlAlone: stored(`'vTemplate' => h.Id, ${to203}`),
  wrongRelated: stored(`'vTemplate' => t.Id, 'vWho' => c.Id, 'vRelated' => 'nope', ${to203}`),
});
const utility = [...texts('vTo', 'vCc', 'vBcc', 'vTemplate', 'vRelated', 'vWho'), ...tail, start('S'), action('1.0.1', [...logged203(read('emailTemplateId', 'vTemplate')), read('ccRecipientAddressList', 'vCc'), read('bccRecipientAddressList', 'vBcc'), { name: 'sendRichBody', value: true }, { name: 'useLineBreaks', value: true }])];
ask(203, 'unsaid_utility', utility, {
  right: stored(`'vTemplate' => t.Id, 'vWho' => c.Id, 'vRelated' => a.Id, ${to203}, 'vCc' => 'cecil@example.org', 'vBcc' => 'boris@example.org'`),
  html: stored(`'vTemplate' => h.Id, 'vWho' => c.Id, 'vRelated' => a.Id, ${to203}`), bare: stored("'vTemplate' => t.Id, 'vWho' => c.Id"),
  noTemplate: stored(`'vWho' => c.Id, 'vRelated' => a.Id, ${to203}`), emptyTemplate: stored(`'vTemplate' => '', 'vWho' => c.Id, ${to203}`),
  wrongTemplate: stored(`'vTemplate' => '00X000000000009AAA', 'vWho' => c.Id, ${to203}`), noWho: stored(`'vTemplate' => t.Id, ${to203}`),
  wrongCc: stored(`'vTemplate' => t.Id, 'vWho' => c.Id, ${to203}, 'vCc' => 'nope'`), nothing: stored(''),
});
ask(203, 'unsaid_short', [...texts('vTemplate', 'vRelated', 'vWho'), ...tail, start('S'), action('1.0.1', [read('emailTemplateId', 'vTemplate'), read('recipientId', 'vWho'), read('relatedRecordId', 'vRelated'), said])], {
  right: stored("'vTemplate' => t.Id, 'vWho' => c.Id, 'vRelated' => a.Id"), lead: stored("'vTemplate' => t.Id, 'vWho' => l.Id"), noTemplate: stored("'vWho' => c.Id, 'vRelated' => a.Id"),
  wrongTemplate: stored("'vTemplate' => 'nope', 'vWho' => c.Id"), noWho: stored("'vTemplate' => t.Id"), nothing: stored(''),
});

ask(203, 'zero_recipients', [...texts('vTo'), ...tail, start('S'), action('1.0.1', [read('emailAddresses', 'vTo'), { name: 'emailSubject', value: 's' }, { name: 'emailBody', value: 'a' }, { name: 'ccRecipientAddressList', value: 'cecil@example.org' }])], {
  onlyCc: go("'vTo' => ''", 'vOut,vMsg', '', COUNT),
});
const unhandled = [read('emailAddresses', 'vTo'), { name: 'emailSubject', value: 's' }, { name: 'emailBody', value: 'a' }, read('ccRecipientAddressList', 'vCc')];
const bare203 = (name: string) => ({ actionCalls: [{ name, actionName: 'emailSimple', actionType: 'emailSimple', versionString: '1.0.1', inputParameters: unhandled }] });
ask(203, 'copies_unhandled', [...texts('vTo', 'vCc'), v('vOut', 'String'), start('S'), bare203('S')], {
  wrong: go(`${to203}, 'vCc' => 'nope'`, 'vOut', '', COUNT),
});
ask(203, 'copies_saved', [{ constants: [{ name: 'vTo', dataType: 'String', value: { stringValue: 'zeta@example.org' } }, { name: 'vCc', dataType: 'String', value: { stringValue: 'nope' } }] }, on('Account', 'RecordAfterSave', ['Name', 'Hq_203_copies_saved'], 'S'), bare203('S')], {
  wrong: "insert new Account(Name = 'Hq_203_copies_saved'); Hq_T.say('saved');",
});
