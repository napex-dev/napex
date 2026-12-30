// A value with an input mode in front of it (#192).
import { ask, assign, child, cond, item, ref, set, start, test, v } from '../ask.ts';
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
