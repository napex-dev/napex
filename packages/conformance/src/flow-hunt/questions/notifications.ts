// Custom notifications and Post to Chatter (#202).
import { FAULT, ask, assign, formula, item, list, needs, on, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

needs({ metadata: [{ path: 'notificationtypes/Hq_Note.notiftype', type: 'CustomNotificationType', member: 'Hq_Note', xml: '<?xml version="1.0" encoding="UTF-8"?>\n<CustomNotificationType xmlns="http://soap.sforce.com/2006/04/metadata"><customNotifTypeName>Hq_Note</customNotifTypeName><desktop>true</desktop><masterLabel>Hq Note</masterLabel><mobile>true</mobile></CustomNotificationType>' }] });
const typeId = "String typeId = [SELECT Id FROM CustomNotificationType WHERE DeveloperName = 'Hq_Note'].Id; Account a = new Account(Name = 'hq'); insert a;";
const feed = "Hq_T.say('feed ' + Hq_T.show([SELECT Type, Body, ParentId FROM FeedItem WHERE ParentId = :a.Id OR ParentId = :UserInfo.getUserId()]).replace(a.Id, 'ACCOUNT').replace(UserInfo.getUserId(), 'ME'));";
for (const caught of [false, true]) {
  const x = caught ? { faultConnector: 'Fault' } : {}, tail = [v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])];
  ask(202, `Notify${caught ? '_caught' : ''}`, [v('vType', 'String'), list('vTo', 'String'), v('vTarget', 'String'), v('vTitle', 'String'), start('N'), { actionCalls: [{ name: 'N', actionName: 'customNotificationAction', actionType: 'customNotificationAction', connector: 'After', ...x, inputParameters: [{ name: 'customNotifTypeId', value: ref('vType') }, { name: 'recipientIds', value: ref('vTo') }, { name: 'title', value: ref('vTitle') }, { name: 'body', value: 'body' }, { name: 'targetId', value: ref('vTarget') }] }] }, ...tail], {
    right: go("'vType' => typeId, 'vTo' => new List<String>{UserInfo.getUserId()}, 'vTarget' => a.Id, 'vTitle' => 't'", 'vOut,vMsg', typeId),
    noTarget: go("'vType' => typeId, 'vTo' => new List<String>{UserInfo.getUserId()}, 'vTitle' => 't'", 'vOut,vMsg', typeId),
    noTitle: go("'vType' => typeId, 'vTo' => new List<String>{UserInfo.getUserId()}, 'vTarget' => a.Id", 'vOut,vMsg', typeId),
    wrongRecipient: go("'vType' => typeId, 'vTo' => new List<String>{'nobody'}, 'vTarget' => a.Id, 'vTitle' => 't'", 'vOut,vMsg', typeId),
    accountRecipient: go("'vType' => typeId, 'vTo' => new List<String>{a.Id}, 'vTarget' => a.Id, 'vTitle' => 't'", 'vOut,vMsg', typeId),
    noRecipients: go("'vType' => typeId, 'vTo' => new List<String>(), 'vTarget' => a.Id, 'vTitle' => 't'", 'vOut,vMsg', typeId),
    wrongType: go("'vType' => 'zzz', 'vTo' => new List<String>{UserInfo.getUserId()}, 'vTarget' => a.Id, 'vTitle' => 't'", 'vOut,vMsg', typeId),
    noType: go("'vTo' => new List<String>{UserInfo.getUserId()}, 'vTarget' => a.Id, 'vTitle' => 't'", 'vOut,vMsg', typeId),
  });
  ask(202, `Chatter${caught ? '_caught' : ''}`, [v('vOn', 'String'), v('vText', 'String'), v('vKind', 'String'), start('N'), { actionCalls: [{ name: 'N', actionName: 'chatterPost', actionType: 'chatterPost', connector: 'After', ...x, inputParameters: [{ name: 'text', value: ref('vText') }, { name: 'subjectNameOrId', value: ref('vOn') }, { name: 'type', value: ref('vKind') }] }] }, ...tail], {
    record: go("'vOn' => a.Id, 'vText' => 'hello'", 'vOut,vMsg', typeId, feed), me: go("'vOn' => UserInfo.getUserName(), 'vText' => 'hello', 'vKind' => 'User'", 'vOut,vMsg', typeId, feed), wrong: go("'vOn' => 'nobody', 'vText' => 'hello'", 'vOut,vMsg', typeId, feed),
    nobody: go("'vText' => 'hello'", 'vOut,vMsg', typeId, feed), noText: go("'vOn' => a.Id", 'vOut,vMsg', typeId, feed), mention: go("'vOn' => a.Id, 'vText' => 'hi @[' + UserInfo.getUserId() + ']'", 'vOut,vMsg', typeId, feed),
  });
}

const sent = "Hq_T.say('limits after ' + Limits.getDmlStatements() + ' ' + Limits.getQueries());";
const notify = (inputs: Record<string, unknown>, more: object = {}) => ({ actionCalls: [{ name: 'N', actionName: 'customNotificationAction', actionType: 'customNotificationAction', ...more, inputParameters: Object.entries(inputs).map(([name, value]) => ({ name, value })) }] });
const full = { customNotifTypeId: ref('cType'), recipientIds: ref('vTo'), title: 'title', body: ref('fBody'), targetId: ref('vTarget') };
const me = "'vTo' => new List<String>{UserInfo.getUserId()}, 'vTarget' => a.Id";
for (const caught of [false, true]) {
  const x = caught ? { faultConnector: 'Fault' } : {}, n = caught ? '_caught' : '';
  const tail = [v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])];
  for (const [kind, id] of [['word', 'zzz'], ['shaped', '0ML000000000001AAA'], ['empty', ''], ['otherId', '001000000000001AAA']])
    ask(202, `Constant_${kind}${n}`, [{ constants: [{ name: 'cType', dataType: 'String', value: id }] }, formula('fBody', 'String', '"b " & {!vTarget}'), list('vTo', 'String'), v('vTarget', 'String'), start('N'), notify(full, { connector: 'After', ...x }), ...tail], { run: go(me, 'vOut,vMsg', typeId) });
  const given = [v('vType', 'String'), list('vTo', 'String'), v('vBody', 'String')];
  const inputs = { customNotifTypeId: ref('vType'), recipientIds: ref('vTo'), title: 'title', body: ref('fBody'), targetId: ref('vTarget') };
  const typed = "'vType' => typeId, 'vTo' => new List<String>{UserInfo.getUserId()}";
  ask(202, `Body_formula${n}`, [...given, formula('fBody', 'String', '"b " & {!vBody}'), v('vTarget', 'String'), start('N'), notify(inputs, { connector: 'After', ...x }), ...tail], {
    filled: go(`${typed}, 'vTarget' => a.Id, 'vBody' => 'x'`, 'vOut,vMsg', typeId), long_: go(`${typed}, 'vTarget' => a.Id, 'vBody' => 'x'.repeat(2000)`, 'vOut,vMsg', typeId), wrongTarget: go(`${typed}, 'vTarget' => 'nope'`, 'vOut,vMsg', typeId), goneTarget: go(`${typed}, 'vTarget' => a.Id`, 'vOut,vMsg', `${typeId} delete a;`), userTarget: go(`${typed}, 'vTarget' => UserInfo.getUserId()`, 'vOut,vMsg', typeId),
    twice: go("'vType' => typeId, 'vTo' => new List<String>{UserInfo.getUserId(), UserInfo.getUserId()}, 'vTarget' => a.Id", 'vOut,vMsg', typeId), oneWrong: go("'vType' => typeId, 'vTo' => new List<String>{UserInfo.getUserId(), 'nobody'}, 'vTarget' => a.Id", 'vOut,vMsg', typeId),
    nullOne: go("'vType' => typeId, 'vTo' => new List<String>{null}, 'vTarget' => a.Id", 'vOut,vMsg', typeId), emptyOne: go("'vType' => typeId, 'vTo' => new List<String>{''}, 'vTarget' => a.Id", 'vOut,vMsg', typeId), noList: go("'vType' => typeId, 'vTarget' => a.Id", 'vOut,vMsg', typeId), unknownUser: go("'vType' => typeId, 'vTo' => new List<String>{'005000000000001AAA'}, 'vTarget' => a.Id", 'vOut,vMsg', typeId),
  });
  ask(202, `No_body${n}`, [...given, v('vTarget', 'String'), start('N'), notify({ customNotifTypeId: ref('vType'), recipientIds: ref('vTo'), title: 'title', targetId: ref('vTarget') }, { connector: 'After', ...x }), ...tail], { run: go(`${typed}, 'vTarget' => a.Id`, 'vOut,vMsg', typeId) });
  const find = { recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: ref('vBody') }], connector: 'N' }] };
  const make = { recordCreates: [{ name: 'C', object: 'Account', storeOutputAutomatically: true, inputAssignments: [{ field: 'Name', value: 'hq made' }], connector: 'N' }] };
  for (const [kind, first, element, target] of [['Found', 'G', find, 'G.Id'], ['Created', 'C', make, 'C']] as const)
    ask(202, `${kind}_target${n}`, [...given, start(first), element, notify({ customNotifTypeId: ref('vType'), recipientIds: ref('vTo'), title: 'title', body: 'body', targetId: ref(target) }, { connector: 'After', ...x }), ...tail], { found: go(`${typed}, 'vBody' => 'hq'`, 'vOut,vMsg', typeId, sent), none: go(`${typed}, 'vBody' => 'nope'`, 'vOut,vMsg', typeId, sent) });
}
ask(202, 'In_save', [on('Account', 'RecordAfterSave', ['Site', 'Hq_202_In_save'], 'G'), list('vTo', 'String'), { recordLookups: [{ name: 'G', object: 'CustomNotificationType', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'DeveloperName', operator: 'EqualTo', value: 'Hq_Note' }], connector: 'A' }] }, assign('A', [item('vTo', ref('$Record.OwnerId'), 'Add')], 'N'), notify({ customNotifTypeId: ref('G.Id'), recipientIds: ref('vTo'), title: ref('$Record.Name'), body: 'body', targetId: ref('$Record.Id') })], {
  three: "Integer d = Limits.getDmlStatements(), q = Limits.getQueries(), w = Limits.getDmlRows(); insert new List<Account>{new Account(Name = 'a', Site = F), new Account(Name = 'b', Site = F), new Account(Name = 'c', Site = F)}; Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ' rows ' + (Limits.getDmlRows() - w) + ' queries ' + (Limits.getQueries() - q));",
});

{
  const some = "String typeId = [SELECT Id FROM CustomNotificationType WHERE DeveloperName = 'Hq_Note'].Id; Contact c = new Contact(LastName = 'hq'); insert c; Case k = new Case(Subject = 'hq'); insert k;";
  const out = (caught: boolean) => [v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'done')]), ...(caught ? [FAULT()] : [])];
  const given = [v('vType', 'String'), list('vTo', 'String'), v('vTitle', 'String'), v('vBody', 'String'), v('vTarget', 'String')];
  const all = { customNotifTypeId: ref('vType'), recipientIds: ref('vTo'), title: ref('vTitle'), body: ref('vBody'), targetId: ref('vTarget') };
  const good: Record<string, string> = { vType: 'typeId', vTo: 'new List<String>{UserInfo.getUserId()}', vTitle: "'Ticket'", vBody: "'See it'", vTarget: 'k.Id' };
  const run = (changed: Record<string, string | null> = {}, before = some) => go(Object.entries({ ...good, ...changed }).flatMap(([name, value]) => (value === null ? [] : [`'${name}' => ${value}`])).join(', '), 'vOut,vMsg', before);
  const me = 'UserInfo.getUserId()';
  const cases: Record<string, string> = {
    typeAndTarget: run({ vType: null, vTarget: null }),
    typeAndRecipients: run({ vType: "'x'", vTo: 'new List<String>()' }),
    recipientsAndTitle: run({ vTo: "new List<String>{'x'}", vTitle: null }),
    titleAndTarget: run({ vTitle: null, vTarget: null }),
    recipientAndTarget: run({ vTo: "new List<String>{'x'}", vTarget: "'x'" }),
    emptyType: run({ vType: "''" }),
    emptyTitle: run({ vTitle: "''" }),
    spaceTitle: run({ vTitle: "' '" }),
    emptyTarget: run({ vTarget: "''" }),
    nullBody: run({ vBody: null }),
    emptyBody: run({ vBody: "''" }),
    shortIds: run({ vType: 'typeId.left(15)', vTo: 'new List<String>{((String) UserInfo.getUserId()).left(15)}', vTarget: '((String) k.Id).left(15)' }),
    contactRecipient: run({ vTo: 'new List<String>{c.Id}' }),
    contactAndMe: run({ vTo: `new List<String>{${me}, c.Id}` }),
    caseRecipient: run({ vTo: 'new List<String>{k.Id}' }),
    madeUpAccount: run({ vTo: "new List<String>{'001000000000009AAA'}" }),
    contactTarget: run({ vTarget: 'c.Id' }),
    madeUpTarget: run({ vTarget: "'500000000000009AAA'" }),
    unknownPrefix: run({ vTarget: "'999000000000001AAA'" }),
    wrongSuffix: run({ vTarget: "((String) k.Id).left(15) + 'ZZZ'" }),
  };
  for (const [name, code] of Object.entries(cases)) ask(202, `Then_${name}`, [...given, start('N'), notify(all, { connector: 'After', faultConnector: 'Fault' }), ...out(true)], { run: code });
  ask(202, 'Then_unhandled', [...given, start('N'), notify(all, { connector: 'After' }), ...out(false)], { run: run({ vTo: "new List<String>{'x'}" }) });

  const inSave = (name: string, title: string, faulted: boolean) =>
    ask(202, `Then_${name}`, [on('Contact', 'RecordAfterSave', ['Department', `Hq_202_Then_${name}`], 'G'), list('vTo', 'String'), v('vMsg', 'String'), assign('A', [item('vTo', ref('$Record.OwnerId'), 'Add')], 'N'), { recordLookups: [{ name: 'G', object: 'CustomNotificationType', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'DeveloperName', operator: 'EqualTo', value: 'Hq_Note' }], connector: 'A' }] }, notify({ customNotifTypeId: ref('G.Id'), recipientIds: ref('vTo'), title: ref(title), body: ref('$Record.LastName'), targetId: ref('$Record.Id') }, faulted ? { faultConnector: 'Fault' } : {}), ...(faulted ? [assign('Fault', [item('vMsg', ref('$Flow.FaultMessage'))])] : [])], {
      two: "try { insert new List<Contact>{new Contact(LastName = 'a', Department = F, Title = 't'), new Contact(LastName = 'b', Department = F)}; Hq_T.say('saved'); } catch (Exception e) { Hq_T.say(Hq_T.err(e).replaceAll('[0-9]{6,}-[0-9]+ \\\\(-?[0-9]+\\\\)', 'N')); }",
    });
  inSave('saveHandled', '$Record.Title', true);
  inSave('saveUnhandled', '$Record.Title', false);
}
