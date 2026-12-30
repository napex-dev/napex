// Constants and decision outcomes (#196).
import { ask, assign, cond, formula, item, needs, on, ref, set, start, template, test, v } from '../ask.ts';
import { go, three } from '../fixtures.ts';

needs({ classes: { Hq_Echo: "public class Hq_Echo { public class Req { @InvocableVariable public String word; } public class Out { @InvocableVariable public String back; } @InvocableMethod public static List<Out> echo(List<Req> ins) { List<Out> outs = new List<Out>(); for (Req i : ins) { Out o = new Out(); o.back = '[' + i.word + ']'; outs.add(o); } return outs; } }" } });

for (const [type, value] of [['String', 'text'], ['Number', 2.5], ['Boolean', true], ['Date', { dateValue: '2026-03-10' }], ['DateTime', { dateTimeValue: '2026-03-10T05:06:07.000Z' }], ['Currency', 2.5]] as const) {
  const c = { constants: [{ name: 'cIt', dataType: type, value }] };
  const x = type === 'Number' || type === 'Currency' ? { scale: 2 } : {};
  ask(196, `Const_${type}_value`, [c, ...set(type, ref('cIt'), x)], { read: go() });
  ask(196, `Const_${type}_text`, [c, template('T', '[{!cIt}]'), ...set('String', ref('T'))], { read: go() });
  ask(196, `Const_${type}_condition`, [c, ...test([cond('cIt', 'EqualTo', ref('cIt'))])], { read: go() });
}
const outcome = (use: object[]) => [v('vIn', 'String'), v('vSkip', 'Boolean'), start('Skip'), { decisions: [
  { name: 'Skip', defaultConnector: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'Skipped', conditionLogic: 'and', conditions: [cond('vSkip', 'EqualTo', true)], connector: 'Use' }] },
  { name: 'D', defaultConnector: 'Use', defaultConnectorLabel: 'no', rules: [{ name: 'IsA', conditionLogic: 'and', conditions: [cond('vIn', 'EqualTo', 'a')], connector: 'Use' }, { name: 'IsB', conditionLogic: 'and', conditions: [cond('vIn', 'EqualTo', 'b')], connector: 'Use' }] }] }, ...use];
const taken = { a: go("'vIn' => 'a', 'vSkip' => false"), b: go("'vIn' => 'b', 'vSkip' => false"), other: go("'vIn' => 'z', 'vSkip' => false"), unreached: go("'vIn' => 'a', 'vSkip' => true") };
ask(196, 'Outcome_value', outcome([v('vOut', 'Boolean'), assign('Use', [item('vOut', ref('IsA'))])]), taken);
ask(196, 'Outcome_text', outcome([v('vOut', 'String'), template('T', '{!IsA}/{!IsB}/{!Skipped}'), assign('Use', [item('vOut', ref('T'))])]), taken);
ask(196, 'Outcome_formula', outcome([v('vOut', 'String'), formula('Fx', 'String', 'IF({!IsA}, "a", IF({!IsB}, "b", "none"))'), assign('Use', [item('vOut', ref('Fx'))])]), taken);
for (const op of ['EqualTo', 'WasVisited', 'WasSelected', 'IsNull']) ask(196, `Outcome_${op}`, outcome([v('vOut', 'String', { value: 'no' }), { decisions: [{ name: 'Use', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('IsA', op, true)], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')])]), taken);

const constant = (name: string, dataType: string, value: unknown) => ({ constants: [{ name, dataType, value }] });
const kept = "for (Account x : [SELECT Name, Site, Description, NumberOfEmployees FROM Account WHERE Name LIKE 'hq%']) Hq_T.say(x.Name + ' ' + x.Site + ' ' + x.Description + ' ' + x.NumberOfEmployees);";
const posted = "for (FeedItem p : [SELECT Body FROM FeedItem WHERE ParentId = :UserInfo.getUserId()]) Hq_T.say(p.Body);";
for (const [n, text] of [['text', 'hq constant'], ['spaces', ' hq two\nlines '], ['empty', ''], ['braces', 'hq {!vIn}']]) {
  const c = constant('cIt', 'String', text);
  ask(196, `Action_${n}`, [c, v('vOut', 'String'), start('N'), { actionCalls: [{ name: 'N', actionName: 'chatterPost', actionType: 'chatterPost', inputParameters: [{ name: 'text', value: ref('cIt') }, { name: 'subjectNameOrId', value: ref('$User.Id') }] }] }], { run: go('', 'vOut', '', posted) });
  ask(196, `Created_${n}`, [c, v('vOut', 'String'), start('C'), { recordCreates: [{ name: 'C', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq made' }, { field: 'Site', value: ref('cIt') }, { field: 'Description', value: ref('cIt') }] }] }], { run: go('', 'vOut', '', kept) });
  ask(196, `Record_${n}`, [c, on('Account', 'RecordBeforeSave', ['Name', `hq Hq_196_Record_${n}`], 'A'), assign('A', [item('$Record.Site', ref('cIt')), item('$Record.Description', ref('cIt'))])], { save: `insert new Account(Name = F.replace('Hq_', 'hq Hq_'), Site = 'old'); ${kept}` });
}
const typed = [constant('cNum', 'Number', 2), constant('cYes', 'Boolean', true), constant('cDay', 'Date', { dateValue: '2026-03-10' })];
ask(196, 'Created_typed', [...typed, v('vOut', 'String'), start('C'), { recordCreates: [{ name: 'C', object: 'Contact', inputAssignments: [{ field: 'LastName', value: 'hq' }, { field: 'DoNotCall', value: ref('cYes') }, { field: 'Birthdate', value: ref('cDay') }, { field: 'Department', value: ref('cNum') }] }] }], { run: go('', 'vOut', '', "Contact k = [SELECT DoNotCall, Birthdate, Department FROM Contact]; Hq_T.say(k.DoNotCall + ' ' + k.Birthdate + ' ' + k.Department);") });
ask(196, 'Updated_and_filtered', [constant('cIt', 'String', 'hq'), v('vOut', 'String'), start('U'), { recordUpdates: [{ name: 'U', object: 'Account', filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: ref('cIt') }], inputAssignments: [{ field: 'Description', value: ref('cIt') }] }] }], { run: go('', 'vOut', three, kept) });
ask(196, 'Apex_input', [constant('cIt', 'String', 'set'), v('vOut', 'String'), start('Act'), { actionCalls: [{ name: 'Act', actionName: 'Hq_Echo', actionType: 'apex', inputParameters: [{ name: 'word', value: ref('cIt') }], outputParameters: [{ name: 'back', assignToReference: 'vOut' }] }] }], { run: go() });
