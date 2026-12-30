// A lookup field assigned on a record variable that holds no record yet (#265).
import { ask, assign, formula, item, list, rec, ref, start, v } from '../ask.ts';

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

type Proof = [name: string, object: string, field: string, good: string, values: Record<string, string>, more?: ReturnType<typeof item>[]];
const id15 = (soql: string) => `String good = String.valueOf([${soql}].Id).left(15);`;
const recordType = (object: string, developer: string) => `String good = [SELECT Id FROM RecordType WHERE SobjectType = '${object}' AND DeveloperName = '${developer}'].Id;`;
const otherType = "[SELECT Id FROM RecordType WHERE SobjectType = 'Sb_Parent__c' LIMIT 1].Id";
const junk = { blank: "'  '", word: "'not an id'", prefix: "'001'", sum: "'001000000000001ZZZ'" };
const proofs: Proof[] = [
  ['CaseAccount', 'Case', 'AccountId', "Account p = new Account(Name = 'q'); insert p; String good = String.valueOf(p.Id).left(15);", { ...junk, contact: "'003000000000001AAA'" }, [item('vRow.Subject', 'seen')]],
  ['Parent', 'Account', 'ParentId', "Account p = new Account(Name = 'q'); insert p; String good = p.Id;", junk, [item('vRow.Name', 'child')]],
  ['Owner', 'Contact', 'OwnerId', id15('SELECT Id FROM User WHERE Id = :UserInfo.getUserId()'), { word: "'not an id'", role: "'00E000000000001AAA'" }, [item('vRow.LastName', 'owned')]],
  ['RtOne', 'Sb_RtOne__c', 'RecordTypeId', recordType('Sb_RtOne__c', 'Sb_RtOnly'), { blank: "'  '", word: "'not an id'", other: otherType, account: "'001000000000001AAA'" }],
  ['RtGold', 'Sb_Nest__c', 'RecordTypeId', recordType('Sb_Nest__c', 'Sb_Tin'), { word: "'gold'", account: "'001000000000001AAA'" }],
];
for (const [n, object, field, good, values, more = []] of proofs) {
  const read = `for (SObject s : [SELECT ${field} FROM ${object}]) Hq_T.say(s.get('${field}') == null ? 'stored none' : 'stored one');`;
  const runs: Record<string, string> = { good: `${good} ${call("'vId' => good")} ${read}`, empty: `${call("'vId' => ''")} ${read}`, nothing: `${call('')} ${read}` };
  for (const [run, value] of Object.entries(values)) runs[run] = `${call(`'vId' => ${value}`)} ${read}`;
  ask(265, `proof_${n}`, [rec('vRow', object), v('vId', 'String'), start('A'), assign('A', [item(`vRow.${field}`, ref('vId')), ...more], 'C'), create], runs);
}
const reports = [rec('vRow', 'Contact'), item('vRow.LastName', 'held')] as const;
for (const [n, source, parts] of [
  ['literal', '', []],
  ['formula', ref('Fx'), [formula('Fx', 'String', '""')]],
  ['default', ref('vDefault'), [v('vDefault', 'String', { value: '' })]],
  ['constant', ref('Cx'), [{ constants: [{ name: 'Cx', dataType: 'String', value: '' }] }]],
] as const) ask(265, `proof_Empty_${n}`, [reports[0], ...parts, start('A'), assign('A', [item('vRow.ReportsToId', source), reports[1]], 'C'), create], { run: `${call('')} ${show('SELECT LastName FROM Contact WHERE ReportsToId = null')}` });
ask(265, 'proof_Listed', [rec('vRow', 'Contact'), list('vRows', 'SObject', { objectType: 'Contact' }), v('vId', 'String'), start('A'), assign('A', [item('vRow.AccountId', ref('vId')), item('vRow.LastName', 'listed'), item('vRows', ref('vRow'), 'Add')], 'C'), { recordCreates: [{ name: 'C', inputReference: 'vRows' }] }], {
  empty: `${call("'vId' => ''")} ${show('SELECT LastName FROM Contact WHERE AccountId = null')}`,
  word: call("'vId' => 'word'"),
});
