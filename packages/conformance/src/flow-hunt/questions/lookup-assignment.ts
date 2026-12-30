// A lookup field assigned on a record variable that holds no record yet (#265).
import { ask, assign, item, rec, ref, start, v } from '../ask.ts';

const create = { recordCreates: [{ name: 'C', inputReference: 'vRow' }] };
const show = (soql: string) => `for (SObject s : [${soql}]) Hq_T.say(Hq_T.show(s).replaceAll('"Id":"[^"]+",?', ''));`;
const call = (inputs: string) => `Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{${inputs}}, ''); Object row = iv.getVariableValue('vRow'); Hq_T.say('row ' + (row == null ? 'null' : Hq_T.show(row).replaceAll('"Id":"[^"]+",?', '')));`;

type Lookup = [name: string, object: string, field: string, parent: string, soql: string, more?: ReturnType<typeof item>[]];
const lookups: Lookup[] = [
  ['Custom', 'Sb_Nest__c', 'Peer__c', "Sb_Nest__c p = new Sb_Nest__c(Code__c = 'p'); insert p; String good = p.Id;", 'SELECT Code__c, Peer__r.Code__c FROM Sb_Nest__c ORDER BY Code__c NULLS LAST'],
  ['RecordType', 'Sb_Parent__c', 'RecordTypeId', "String good = [SELECT Id FROM RecordType WHERE SobjectType = 'Sb_Parent__c' AND DeveloperName = 'Sb_Alpha'].Id;", 'SELECT Name, RecordType.DeveloperName FROM Sb_Parent__c', [item('vRow.Name', 'made')]],
  ['Defaulted', 'Sb_RtDef__c', 'RecordTypeId', "String good = [SELECT Id FROM RecordType WHERE SobjectType = 'Sb_RtDef__c' AND DeveloperName = 'Sb_DefB'].Id;", 'SELECT RecordType.DeveloperName FROM Sb_RtDef__c'],
  ['Account', 'Contact', 'AccountId', "Account p = new Account(Name = 'p'); insert p; String good = p.Id;", 'SELECT LastName, Account.Name FROM Contact', [item('vRow.LastName', 'made')]],
  ['Contact', 'Sb_Reader__c', 'Contact__c', "Contact p = new Contact(LastName = 'p'); insert p; String good = p.Id;", 'SELECT Contact__r.LastName FROM Sb_Reader__c'],
  ['Master', 'Sb_Child__c', 'Parent__c', "Sb_Parent__c p = new Sb_Parent__c(Name = 'p'); insert p; String good = p.Id;", 'SELECT Kind__c, Parent__r.Name FROM Sb_Child__c'],
];
for (const [n, object, field, parent, soql, more = []] of lookups) {
  const vars = [rec('vRow', object), v('vId', 'String')];
  const runs = {
    given: `${parent} ${call("'vId' => good")} ${show(soql)}`,
    empty: `${call("'vId' => ''")} ${show(soql)}`,
    nothing: `${call('')} ${show(soql)}`,
    notAnId: `${call("'vId' => 'nope'")} ${show(soql)}`,
    wrongKind: `${call("'vId' => UserInfo.getUserId()")} ${show(soql)}`,
  };
  ask(265, `${n}_create`, [...vars, start('A'), assign('A', [item(`vRow.${field}`, ref('vId')), ...more], 'C'), create], runs);
  ask(265, `${n}_left`, [...vars, start('A'), assign('A', [item(`vRow.${field}`, ref('vId'))])], { given: `${parent} ${call("'vId' => good")}`, empty: call("'vId' => ''"), nothing: call('') });
  if (more.length) ask(265, `${n}_after_text`, [...vars, start('A'), assign('A', [...more, item(`vRow.${field}`, ref('vId'))], 'C'), create], runs);
}
ask(265, 'Twice', [rec('vRow', 'Contact'), v('vId', 'String'), v('vNone', 'String'), start('A'), assign('A', [item('vRow.AccountId', ref('vId')), item('vRow.AccountId', ref('vNone'))])], { given: `Account p = new Account(Name = 'p'); insert p; ${call("'vId' => p.Id")}`, nothing: call('') });
ask(265, 'Literal', [rec('vRow', 'Contact'), start('A'), assign('A', [item('vRow.AccountId', '001000000000001AAA'), item('vRow.LastName', 'made')], 'C'), create], { run: `${call('')} ${show('SELECT LastName, AccountId FROM Contact')}` });
