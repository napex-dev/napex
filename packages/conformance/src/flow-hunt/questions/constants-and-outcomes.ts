// Constants and decision outcomes (#196).
import { ask, assign, cond, formula, item, needs, on, rec, ref, set, start, template, test, v } from '../ask.ts';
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

needs({ classes: {
  Hq_Pair: "public class Hq_Pair { public class Req { @InvocableVariable public String first; @InvocableVariable public String second; } public class Out { @InvocableVariable public String back; } @InvocableMethod public static List<Out> pair(List<Req> ins) { List<Out> outs = new List<Out>(); for (Req i : ins) { Out o = new Out(); o.back = '[' + i.first + '][' + i.second + '] ' + (i.first == null) + ' ' + (i.second == null); outs.add(o); } return outs; } }",
  Hq_Must: "public class Hq_Must { public class Req { @InvocableVariable(required=true) public String word; } public class Out { @InvocableVariable public String back; } @InvocableMethod public static List<Out> must(List<Req> ins) { List<Out> outs = new List<Out>(); for (Req i : ins) { Out o = new Out(); o.back = '<' + i.word + '>'; outs.add(o); } return outs; } }",
} });

const words = (held: Record<string, string>) => ({ constants: Object.entries(held).map(([name, value]) => ({ name, dataType: 'String', value })) });
const apex = (actionName: string, inputs: Record<string, string>, fault: boolean) => ({ actionCalls: [{ name: 'Act', actionName, actionType: 'apex', inputParameters: Object.entries(inputs).map(([name, held]) => ({ name, value: ref(held) })), outputParameters: [{ name: 'back', assignToReference: 'vOut' }], ...(fault && { faultConnector: 'Bad' }) }] });
const caught = [v('vOut', 'String'), start('Act')];
const bad = assign('Bad', [item('vOut', ref('$Flow.FaultMessage'))]);
ask(196, 'Prove_apex_pair', [words({ cOne: ' north\nsouth ', cTwo: '' }), ...caught, apex('Hq_Pair', { first: 'CONE', second: 'ctwo' }, false)], { run: go() });
ask(196, 'Prove_apex_padded', [words({ cOne: 'west  ', cTwo: '   ' }), ...caught, apex('Hq_Pair', { first: 'cOne', second: 'cTwo' }, false)], { run: go() });
ask(196, 'Prove_apex_must_set', [words({ cOne: 'given' }), ...caught, apex('Hq_Must', { word: 'cOne' }, false)], { run: go() });
ask(196, 'Prove_apex_must_empty', [words({ cOne: '' }), ...caught, apex('Hq_Must', { word: 'cOne' }, false)], { run: go() });
ask(196, 'Prove_apex_must_caught', [words({ cOne: '' }), ...caught, apex('Hq_Must', { word: 'cOne' }, true), bad], { run: go() });

const creates = (object: string, fields: Record<string, unknown>) => ({ recordCreates: [{ name: 'C', object, inputAssignments: Object.entries(fields).map(([field, value]) => ({ field, value })) }] });
const flowRun = [v('vOut', 'String'), start('C')];
const contacts = "for (Contact k : [SELECT LastName, Title, Department, Email, Phone, Description, LeadSource FROM Contact ORDER BY LastName]) Hq_T.say(k.LastName + '|' + k.Title + '|' + k.Department + '|' + k.Email + '|' + k.Phone + '|' + k.Description + '|' + k.LeadSource);";
ask(196, 'Prove_created', [words({ cName: 'Nyberg', cTitle: 'Chief', cMail: 'Kit.Berg@Example.COM', cPhone: '12 34 56', cNotes: 'first\nsecond\n\nfourth', cSource: 'web', cNone: '' }), ...flowRun, creates('Contact', { LastName: ref('cName'), Title: ref('cTitle'), Email: ref('cMail'), Phone: ref('cPhone'), Description: ref('cNotes'), LeadSource: ref('cSource'), Department: ref('cNone') })], { run: go('', 'vOut', '', contacts) });
ask(196, 'Prove_created_padded', [words({ cName: '  Padded ', cNotes: '  kept\nhow  ', cBlank: '   ' }), ...flowRun, creates('Contact', { LastName: ref('cName'), Description: ref('cNotes'), Title: ref('cBlank') })], { run: go('', 'vOut', '', contacts) });
ask(196, 'Prove_created_long', [words({ cName: 'x'.repeat(90) }), ...flowRun, creates('Contact', { LastName: ref('cName') })], { run: go('', 'vOut', '', contacts) });
const changed = (filters: readonly object[], fields: Record<string, unknown>) => ({ recordUpdates: [{ name: 'C', object: 'Contact', filterLogic: 'and', filters, inputAssignments: Object.entries(fields).map(([field, value]) => ({ field, value })) }] });
const filter = (field: string, operator: string, held: string) => ({ field, operator, value: ref(held) });
const people = "insert new List<Contact>{new Contact(LastName = 'hq a', Title = 'Chief', Department = 'North'), new Contact(LastName = 'hq b', Department = 'Northern'), new Contact(LastName = 'hq c', Title = 'Clerk', Department = 'South')};";
for (const [n, operator, field, text] of [['equal_empty', 'EqualTo', 'Title', ''], ['not_empty', 'NotEqualTo', 'Title', ''], ['not', 'NotEqualTo', 'Department', 'North'], ['contains', 'Contains', 'Department', 'orth'], ['starts', 'StartsWith', 'Department', 'North'], ['ends', 'EndsWith', 'Department', 'ern'], ['padded', 'EqualTo', 'Department', 'North '], ['contains_empty', 'Contains', 'Department', '']] as const)
  ask(196, `Prove_filter_${n}`, [words({ cIt: text, cMark: 'hit' }), ...flowRun, changed([filter(field, operator, 'cIt')], { Phone: ref('cMark') })], { run: go('', 'vOut', people, contacts) });
ask(196, 'Prove_cleared', [words({ cNone: '', cDep: 'South' }), ...flowRun, changed([filter('Department', 'EqualTo', 'cDep')], { Title: ref('cNone') })], { run: go('', 'vOut', people, contacts) });
ask(196, 'Prove_looked_up', [words({ cDep: 'South' }), v('vOut', 'String'), start('G'), { recordLookups: [{ name: 'G', object: 'Contact', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [filter('Department', 'EqualTo', 'cDep')], connector: 'Put' }] }, assign('Put', [item('vOut', ref('G.LastName'))])], { run: go('', 'vOut', people) });
ask(196, 'Prove_variable_field', [words({ cName: 'Lindqvist', cTitle: 'Owner' }), rec('vRow', 'Contact'), v('vOut', 'String'), start('A'), assign('A', [item('vRow.LastName', ref('cName')), item('vRow.Title', ref('cTitle'))], 'C'), { recordCreates: [{ name: 'C', inputReference: 'vRow' }] }], { run: go('', 'vOut', '', contacts) });

const leads = "for (Lead l : [SELECT LastName, Company, Title, Description, Rating FROM Lead]) Hq_T.say(l.Company + '|' + l.Title + '|' + l.Description + '|' + l.Rating);";
const lead = (n: string) => `insert new Lead(LastName = 'hq', Company = '${`Hq_196_Prove_${n}`}', Title = 'old', Description = 'old'); ${leads}`;
const leadStart = (n: string, type: 'RecordBeforeSave' | 'RecordAfterSave') => on('Lead', type, ['Company', `Hq_196_Prove_${n}`], 'A');
const held = { cTitle: 'Buyer', cNotes: 'one\nand two', cHeat: 'Hot', cNone: '' };
ask(196, 'Prove_before_assigned', [words(held), leadStart('before_assigned', 'RecordBeforeSave'), assign('A', [item('$Record.Title', ref('cNone')), item('$Record.Description', ref('cNotes')), item('$Record.Rating', ref('cHeat'))])], { save: lead('before_assigned') });
const own = (fields: Record<string, string>) => ({ recordUpdates: [{ name: 'A', inputReference: '$Record', inputAssignments: Object.entries(fields).map(([field, name]) => ({ field, value: ref(name) })) }] });
ask(196, 'Prove_before_updated', [words(held), leadStart('before_updated', 'RecordBeforeSave'), own({ Title: 'cTitle', Description: 'cNotes' })], { save: lead('before_updated') });
ask(196, 'Prove_after_updated', [words(held), leadStart('after_updated', 'RecordAfterSave'), own({ Title: 'cNone', Description: 'cNotes', Rating: 'cHeat' })], { save: lead('after_updated') });

const logged = `Hq_T.say('emails ' + Limits.getEmailInvocations()); for (EmailMessage m : [SELECT Subject, ToAddress, TextBody FROM EmailMessage]) Hq_T.say(m.ToAddress + '|' + m.Subject + '|' + m.TextBody);`;
const mail = (listed: boolean) => ({ actionCalls: [{ name: 'S', actionName: 'emailSimple', actionType: 'emailSimple', versionString: listed ? '3.0.1' : '1.0.1', faultConnector: 'Bad', inputParameters: [listed ? { name: 'recipientAddresses', value: { collectionElements: [{ elementReference: 'cTo' }] } } : { name: 'emailAddresses', value: ref('cTo') }, { name: 'emailSubject', value: ref('cHead') }, { name: 'emailBody', value: ref('cBody') }, { name: 'logEmailOnSend', value: true }] }] });
for (const listed of [false, true])
  for (const [n, head, body, to] of [['set', 'News', 'Come by', 'kit@example.com'], ['no_body', 'News', '', 'kit@example.com'], ['no_subject', '', 'Come by', 'kit@example.com'], ['no_address', 'News', 'Come by', '']] as const)
    ask(196, `Prove_mail_${n}_${listed ? 'list' : 'text'}`, [words({ cHead: head, cBody: body, cTo: to }), v('vOut', 'String'), start('S'), mail(listed), bad], { run: go('', 'vOut', '', logged) });

const sites = "for (Account x : [SELECT Name, Site, Description FROM Account WHERE Name LIKE 'hq%' ORDER BY Name]) Hq_T.say(x.Name + '|' + x.Site + '|' + x.Description);";
ask(196, 'Prove_literal_lines', [...flowRun, creates('Account', { Name: 'hq literal', Site: ' up\ndown ', Description: ' up\ndown ' })], { run: go('', 'vOut', '', sites) });
ask(196, 'Prove_literal_before', [on('Account', 'RecordBeforeSave', ['Name', 'hq Hq_196_Prove_literal_before'], 'A'), assign('A', [item('$Record.Site', ' up\ndown '), item('$Record.Description', ' up\ndown ')])], { save: `insert new Account(Name = 'hq Hq_196_Prove_literal_before'); insert new Account(Name = 'hq apex', Site = ' up\\ndown ', Description = ' up\\ndown '); ${sites}` });
