// Custom notifications and Post to Chatter (#202).
import { FAULT, ask, assign, item, list, needs, ref, start, v } from '../ask.ts';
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
