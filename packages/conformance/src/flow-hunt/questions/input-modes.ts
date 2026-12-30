// A value with an input mode in front of it (#192).
import { ask, assign, child, cond, formula, item, rec, ref, set, start, template, test, v } from '../ask.ts';
import { go, left, three } from '../fixtures.ts';

for (const mode of ['Custom', 'Resource', 'Formula']) for (const [n, type, value] of [['text', 'String', { stringValue: 'x' }], ['number', 'Number', { numberValue: 3 }], ['yes', 'Boolean', { booleanValue: true }], ['ref', 'String', { elementReference: 'vIn' }], ['none', 'String', {}]] as const)
  ask(192, `${mode}_${n}`, [v('vIn', 'String'), ...set(type, { inputConfiguratorMode: mode, ...value }, type === 'Number' ? { scale: 0 } : {})], { read: go("'vIn' => 'given'") });
ask(192, 'In_condition', [v('vIn', 'String'), ...test([cond('vIn', 'EqualTo', { inputConfiguratorMode: 'Custom', stringValue: 'x' })])], { same: go("'vIn' => 'x'"), other: go("'vIn' => 'y'") });

const custom = (value: object) => ({ inputConfiguratorMode: 'Custom', ...value }), resource = (name: string) => ({ inputConfiguratorMode: 'Resource', elementReference: name });
const given = { read: go("'vIn' => 'hq given'", 'vOut', three, left) };
for (const [n, value] of [['text', custom({ stringValue: 'hq made' })], ['ref', resource('vIn')]] as const) {
  ask(192, `Field_${n}`, [v('vIn', 'String'), v('vOut', 'String'), start('C'), { recordCreates: [{ name: 'C', object: 'Account', inputAssignments: [{ field: 'Name', value }, { field: 'Site', value }] }] }], given);
  ask(192, `Filter_${n}`, [v('vIn', 'String'), v('vOut', 'String', { value: 'none' }), start('G'), { recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Name', operator: 'NotEqualTo', value }], sortField: 'Name', sortOrder: 'Asc', connector: 'A' }] }, assign('A', [item('vOut', ref('G.Name'))])], given);
  ask(192, `Action_${n}`, [v('vIn', 'String'), v('vOut', 'String'), start('N'), { actionCalls: [{ name: 'N', actionName: 'chatterPost', actionType: 'chatterPost', inputParameters: [{ name: 'text', value }, { name: 'subjectNameOrId', value: resource('$User.Id') }] }] }], { read: go("'vIn' => 'hq given'", 'vOut', '', "for (FeedItem p : [SELECT Body FROM FeedItem WHERE ParentId = :UserInfo.getUserId()]) Hq_T.say(p.Body);") });
  const kid = child(192, `Kid_${n}`, [v('vIn', 'String'), v('vOut', 'String'), start('A'), assign('A', [item('vOut', ref('vIn'))])]);
  ask(192, `Subflow_${n}`, [v('vIn', 'String'), v('vOut', 'String'), start('K'), { subflows: [{ name: 'K', flowName: kid, inputAssignments: [{ name: 'vIn', value }], outputAssignments: [{ name: 'vOut', assignToReference: 'vOut' }] }] }], given);
}
ask(192, 'Custom_date', set('Date', custom({ dateValue: '2026-03-10' })), { read: go() });
ask(192, 'Custom_datetime', set('DateTime', custom({ dateTimeValue: '2026-03-10T05:06:07.000Z' })), { read: go() });
ask(192, 'Custom_empty_text', set('String', custom({ stringValue: '' })), { read: go() });

const written = (value: unknown) => custom(value as object);
const amount = (name: string) => v(name, 'Number', { scale: 2 });
const say = (query: string) => `for (SObject k : ${query}) Hq_T.say(String.valueOf(k));`;
const read = { read: go() };
ask(192, 'P_decimal', set('Number', written({ numberValue: -12.5 }), { scale: 2 }), read);
ask(192, 'P_currency', set('Currency', written({ numberValue: 1000.25 }), { scale: 2 }), read);
ask(192, 'P_false', set('Boolean', written({ booleanValue: false }), { value: 'true' }), read);
ask(192, 'P_record_field', [rec('vRow', 'Contact'), ...set('String', resource('vRow.LastName'))], { read: go("'vRow' => new Contact(LastName = 'Vale')"), nothing: go() });
ask(192, 'P_formula', [formula('f', 'Number', '6 * 7', { scale: 1 }), ...set('Number', resource('f'), { scale: 1 })], read);
ask(192, 'P_template', [template('T', 'made of parts'), ...set('String', resource('T'))], read);
ask(192, 'P_constant', [{ constants: [{ name: 'K', dataType: 'String', value: { stringValue: 'fixed' } }] }, ...set('String', resource('K'))], read);
ask(192, 'P_add', [amount('vOut'), start('A'), assign('A', [item('vOut', written({ numberValue: 4 })), item('vOut', written({ numberValue: 2.5 }), 'Add')])], read);
ask(192, 'P_append', [v('vIn', 'String'), v('vOut', 'String'), start('A'), assign('A', [item('vOut', written({ stringValue: 'a' })), item('vOut', resource('vIn'), 'Add')])], { read: go("'vIn' => 'b'") });
ask(192, 'P_default', [v('vOut', 'String', { value: written({ stringValue: 'begun' }) }), start('A'), assign('A', [item('vOut', '!', 'Add')])], read);
ask(192, 'P_default_number', [v('vOut', 'Number', { scale: 0, value: written({ numberValue: 8 }) }), start('A'), assign('A', [item('vOut', { numberValue: 1 }, 'Add')])], read);
ask(192, 'P_constant_written', [{ constants: [{ name: 'K', dataType: 'String', value: written({ stringValue: 'fixed' }) }] }, ...set('String', resource('K'))], read);
for (const [n, operator, value] of [['over', 'GreaterThan', written({ numberValue: 10 })], ['same', 'EqualTo', resource('vMax')]] as const)
  ask(192, `P_decide_${n}`, [amount('vIn'), amount('vMax'), ...test([cond('vIn', operator, value)])], { low: go("'vIn' => 3, 'vMax' => 3"), high: go("'vIn' => 30, 'vMax' => 3") });
const firms = "insert new List<Account>{new Account(Name = 'hq1', NumberOfEmployees = 5), new Account(Name = 'hq2', NumberOfEmployees = 50)};";
ask(192, 'P_filter_number', [v('vOut', 'String', { value: 'none' }), start('G'), { recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'NumberOfEmployees', operator: 'GreaterThan', value: written({ numberValue: 10 }) }], connector: 'A' }] }, assign('A', [item('vOut', ref('G.Name'))])], { read: go('', 'vOut', firms) });
ask(192, 'P_filter_boolean', [v('vOut', 'String', { value: 'none' }), start('G'), { recordLookups: [{ name: 'G', object: 'Contact', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'DoNotCall', operator: 'EqualTo', value: written({ booleanValue: true }) }], connector: 'A' }] }, assign('A', [item('vOut', ref('G.LastName'))])],
  { read: go('', 'vOut', "insert new List<Contact>{new Contact(LastName = 'hqa'), new Contact(LastName = 'hqb', DoNotCall = true)};") });
const deal = "for (Opportunity k : [SELECT Name, StageName, CloseDate, Amount, Description, NextStep FROM Opportunity]) Hq_T.say(k.Name + ' ' + k.StageName + ' ' + k.CloseDate + ' ' + k.Amount + ' ' + k.Description + ' ' + k.NextStep);";
const opportunity = [{ field: 'Name', value: written({ stringValue: 'hq deal' }) }, { field: 'StageName', value: written({ stringValue: 'Prospecting' }) }, { field: 'CloseDate', value: written({ dateValue: '2027-01-31' }) }, { field: 'Amount', value: written({ numberValue: 250.75 }) }];
ask(192, 'P_create_typed', [start('C'), { recordCreates: [{ name: 'C', object: 'Opportunity', inputAssignments: opportunity }] }], { read: go('', '', '', deal) });
ask(192, 'P_create_converted', [start('C'), { recordCreates: [{ name: 'C', object: 'Opportunity', inputAssignments: [...opportunity, { field: 'Description', value: written({ numberValue: 7 }) }, { field: 'NextStep', value: written({ dateValue: '2027-02-28' }) }] }] }], { read: go('', '', '', deal) });
ask(192, 'P_create_from_variable', [amount('vIn'), start('C'), { recordCreates: [{ name: 'C', object: 'Opportunity', inputAssignments: [...opportunity, { field: 'Description', value: resource('vIn') }] }] }], { read: go("'vIn' => 9.5", '', '', deal) });
ask(192, 'P_update', [start('U'), { recordUpdates: [{ name: 'U', object: 'Contact', filterLogic: 'and', filters: [{ field: 'LastName', operator: 'EqualTo', value: written({ stringValue: 'hqa' }) }], inputAssignments: [{ field: 'Title', value: written({ stringValue: 'set' }) }, { field: 'DoNotCall', value: written({ booleanValue: true }) }] }] }],
  { read: go('', '', "insert new Contact(LastName = 'hqa');", say('[SELECT Title, DoNotCall FROM Contact]')) });
const kid = child(192, 'P_Kid', [amount('vIn'), amount('vOut'), start('A'), assign('A', [item('vOut', ref('vIn'))])]);
ask(192, 'P_subflow', [amount('vOut'), start('K'), { subflows: [{ name: 'K', flowName: kid, inputAssignments: [{ name: 'vIn', value: written({ numberValue: 6.25 }) }], outputAssignments: [{ name: 'vOut', assignToReference: 'vOut' }] }] }], read);
for (const [n, field, value] of [['text', 'Title', written({ stringValue: 'Hq_192_P_entry_text' })], ['boolean', 'DoNotCall', written({ booleanValue: true })]] as const) {
  const name = `P_entry_${n}`;
  ask(192, name, [{ start: { connector: 'A', object: 'Contact', triggerType: 'RecordBeforeSave', recordTriggerType: 'Create', filterLogic: 'and', filters: [{ field, operator: 'EqualTo', value }, { field: 'Department', operator: 'EqualTo', value: written({ stringValue: `Hq_192_${name}` }) }] } }, assign('A', [item('$Record.Description', written({ stringValue: 'ran' }))])], {
    met: `Contact c = new Contact(LastName = 'k', Title = F, DoNotCall = true, Department = F); insert c; Hq_T.say([SELECT Description FROM Contact WHERE Id = :c.Id].Description);`,
    unmet: `Contact c = new Contact(LastName = 'k', Department = F); insert c; Hq_T.say([SELECT Description FROM Contact WHERE Id = :c.Id].Description);`,
  });
}
