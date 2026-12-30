// Outputs a subflow stores (#185) and a fault inside one (#186).
import { FAULT, ask, assign, child, cond, formula, item, list, on, rec, ref, start, template, v } from '../ask.ts';
import { go, left } from '../fixtures.ts';

const kid = child(185, 'Kid', [v('vMode', 'String'), v('oText', 'String'), v('oNum', 'Number', { scale: 2 }), v('oYes', 'Boolean'), v('oDay', 'Date'), rec('oRow', 'Account'), rec('oRows', 'Account', { isCollection: true }), list('oTexts', 'String'), start('D'),
  { decisions: [{ name: 'D', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vMode', 'EqualTo', 'set')], connector: 'A' }] }] },
  assign('A', [item('oText', 'kid'), item('oNum', 1.5), item('oYes', true), item('oDay', { dateValue: '2026-03-10' }), item('oRow.Name', 'row'), item('oTexts', 'one', 'Add')])]);
const kidIn = { set: go("'vMode' => 'set'"), unset: go("'vMode' => 'no'") };
const parent = { subflows: [{ name: 'Kid', flowName: kid, storeOutputAutomatically: true, inputAssignments: [{ name: 'vMode', value: ref('vMode') }], connector: 'A' }] };
for (const [n, type, x] of [['oText', 'String', {}], ['oNum', 'Number', { scale: 2 }], ['oYes', 'Boolean', {}], ['oDay', 'Date', {}], ['oRow', 'SObject', { objectType: 'Account' }], ['oRows', 'SObject', { objectType: 'Account', isCollection: true }], ['oTexts', 'String', { isCollection: true }]] as const) {
  ask(185, `Read_${n}`, [v('vMode', 'String'), v('vOut', type, x), start('Kid'), parent, assign('A', [item('vOut', ref(`Kid.${n}`))])], kidIn);
  if (n !== 'oRow' && n !== 'oRows' && n !== 'oTexts') ask(185, `Text_${n}`, [v('vMode', 'String'), v('vOut', 'String'), template('T', `[{!Kid.${n}}]`), start('Kid'), parent, assign('A', [item('vOut', ref('T'))])], kidIn);
  ask(185, `Null_${n}`, [v('vMode', 'String'), v('vOut', 'String', { value: 'filled' }), start('Kid'), parent, { decisions: [{ name: 'A', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond(`Kid.${n}`, 'IsNull', true)], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'null')])], kidIn);
}
ask(185, 'Read_row_field', [v('vMode', 'String'), v('vOut', 'String'), start('Kid'), parent, assign('A', [item('vOut', ref('Kid.oRow.Name'))])], kidIn);
const badCreate = (name: string, x = {}) => ({ recordCreates: [{ name, object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq bad' }, { field: 'Site', value: ref('vLong') }], connector: 'Kept', ...x }] });
const longs = { fails: go("'vLong' => 'x'.repeat(200)", 'vOut,vMsg', '', left), fine: go("'vLong' => 'x'", 'vOut,vMsg', '', left) };
for (const own of [false, true]) {
  const boom = child(186, own ? 'KidCaught' : 'KidBare', [v('vLong', 'String'), v('vMsg', 'String'), v('vOut', 'String'), start('First'), { recordCreates: [{ name: 'First', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq first' }], connector: 'Bad' }] }, badCreate('Bad', own ? { faultConnector: 'Fault' } : {}), assign('Kept', [item('vOut', 'kid after')]), ...(own ? [FAULT()] : [])]);
  const call = { subflows: [{ name: 'Kid', flowName: boom, inputAssignments: [{ name: 'vLong', value: ref('vLong') }], outputAssignments: [{ name: 'vMsg', assignToReference: 'vMsg' }], connector: 'After' }] };
  ask(186, `Parent_${own ? 'KidCaught' : 'KidBare'}`, [v('vLong', 'String'), v('vMsg', 'String'), v('vOut', 'String'), start('Kid'), call, assign('After', [item('vOut', 'parent after')])], longs);
  const n = `Save_${own ? 'KidCaught' : 'KidBare'}`;
  ask(186, n, [on('Contact', 'RecordAfterSave', ['Title', `Hq_186_${n}`], 'Kid'), v('vMsg', 'String'), formula('fLong', 'String', 'RPAD("x", 200, {!$Record.Department})'), { subflows: [{ name: 'Kid', flowName: boom, inputAssignments: [{ name: 'vLong', value: ref('fLong') }] }] }], { save: `Contact c = new Contact(LastName = 'x', Title = F, Department = 'y'); Database.SaveResult r = Database.insert(c, false); Hq_T.say('' + r.isSuccess() + ' ' + r.getErrors()); ${left}`, thrown: `insert new Contact(LastName = 'x', Title = F, Department = 'y');` });
}

const maker = child(185, 'Maker', [v('vName', 'String'), rec('oRow', 'Contact'), rec('oRows', 'Contact', { isCollection: true }), v('oMoment', 'DateTime'), v('oCount', 'Number', { scale: 0 }), start('D'),
  { decisions: [{ name: 'D', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vName', 'NotEqualTo', 'skip')], connector: 'A' }] }] },
  assign('A', [item('oRow.LastName', ref('vName')), item('oRows', ref('oRow'), 'Add'), item('oRows', ref('oRow'), 'Add'), item('oMoment', { dateTimeValue: '2026-03-10T05:06:07.000Z' }), item('oCount', ref('oRows'), 'AssignCount')])]);
const made = (value: unknown, then: string) => ({ name: 'Kid', flowName: maker, storeOutputAutomatically: true, inputAssignments: [{ name: 'vName', value }], connector: then });
const loopNames = [list('vNames', 'String'), v('vOut', 'String'), { loops: [{ name: 'L', collectionReference: 'vNames', iterationOrder: 'Asc', nextValueConnector: 'Kid', noMoreValuesConnector: 'End' }] }];
ask(185, 'In_loop', [...loopNames, start('L'), { subflows: [made(ref('L'), 'A')] }, assign('A', [item('vOut', ref('Kid.oRow.LastName'), 'Add'), item('vOut', ';', 'Add')], 'L'), assign('End', [item('vOut', ref('Kid.oMoment'), 'Add')])], { skipLast: go("'vNames' => new List<String>{'a', 'skip'}"), two: go("'vNames' => new List<String>{'a', 'b'}"), none: go("'vNames' => new List<String>()") });
ask(185, 'Then_created', [v('vName', 'String'), v('vOut', 'Number', { scale: 0 }), start('Kid'), { subflows: [made(ref('vName'), 'C')] }, { recordCreates: [{ name: 'C', inputReference: 'Kid.oRow', connector: 'A' }] }, assign('A', [item('vOut', ref('Kid.oCount'))])], { set: go("'vName' => 'made'", 'vOut', '', "for (Contact k : [SELECT LastName FROM Contact]) Hq_T.say(k.LastName);") });
ask(185, 'Never_called', [v('vName', 'String'), v('vOut', 'String', { value: 'filled' }), start('D'), { decisions: [{ name: 'D', defaultConnector: 'A', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vName', 'EqualTo', 'call')], connector: 'Kid' }] }] }, { subflows: [made(ref('vName'), 'A')] }, assign('A', [item('vOut', ref('Kid.oRow.LastName'))])], { called: go("'vName' => 'call'"), skipped: go("'vName' => 'no'") });

const giver = child(185, 'Giver', [v('vHow', 'String'), v('tWord', 'String'), v('nBig', 'Number', { scale: 0 }), v('cAmt', 'Currency', { scale: 2 }), v('bNo', 'Boolean'), v('dtAt', 'DateTime'), rec('rCon', 'Contact'), rec('rCases', 'Case', { isCollection: true }), rec('rOne', 'Case'), list('lNums', 'Number', { scale: 1 }), list('lDays', 'Date'), list('lWords', 'String'), start('D'),
  { decisions: [{ name: 'D', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vHow', 'NotEqualTo', 'idle')], connector: 'A' }] }] },
  assign('A', [item('tWord', ref('vHow')), item('nBig', 4200000), item('cAmt', 1250), item('bNo', false), item('dtAt', { dateTimeValue: '2026-11-02T23:30:00.000Z' }), item('rCon.LastName', ref('vHow')), item('rCon.Title', 'chief'), item('rOne.Subject', 'first case'), item('rCases', ref('rOne'), 'Add'), item('rOne.Subject', 'second case'), item('rCases', ref('rOne'), 'Add'), item('lNums', 2.5, 'Add'), item('lNums', 40, 'Add'), item('lDays', { dateValue: '2026-01-31' }, 'Add'), item('lWords', 'red', 'Add'), item('lWords', 'blue', 'Add')])]);
const calls = (value: unknown, then?: string, name = 'Call', x = {}) => ({ name, flowName: giver, storeOutputAutomatically: true, inputAssignments: [{ name: 'vHow', value }], ...(then && { connector: then }), ...x });
const how = { full: go("'vHow' => 'full'"), idle: go("'vHow' => 'idle'") };
const given = (name: string, out: object, parts: readonly object[], runs: Record<string, string> = how) => ask(185, `P_${name}`, [v('vHow', 'String'), out, start('Call'), { subflows: [calls(ref('vHow'), 'A')] }, ...parts], runs);
const into = (name: string, out: object, from: string, runs = how) => given(name, out, [assign('A', [item('vOut', ref(from))])], runs);
const word = v('vOut', 'String');
const shown = (name: string, from: string) => given(name, word, [template('T', `<{!Call.${from}}>`), assign('A', [item('vOut', ref('T'))])]);
const is = (name: string, conditions: object[]) => given(name, v('vOut', 'String', { value: 'no' }), [{ decisions: [{ name: 'A', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions, connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')])]);
into('currency', v('vOut', 'Currency', { scale: 2 }), 'Call.cAmt');
into('whole', v('vOut', 'Number', { scale: 0 }), 'Call.nBig');
into('moment', v('vOut', 'DateTime'), 'Call.dtAt');
into('title', word, 'Call.rCon.Title');
into('email', word, 'Call.rCon.Email');
into('dates', list('vOut', 'Date'), 'Call.lDays');
into('numbers', list('vOut', 'Number', { scale: 1 }), 'Call.lNums');
into('cases', rec('vOut', 'Case', { isCollection: true }), 'Call.rCases');
for (const [n, from] of [['amt', 'cAmt'], ['big', 'nBig'], ['flag', 'bNo'], ['at', 'dtAt'], ['field', 'rCon.Title']] as const) shown(`show_${n}`, from);
is('word_equal', [cond('Call.tWord', 'EqualTo', 'FULL')]);
is('big_over', [cond('Call.nBig', 'GreaterThan', 10)]);
is('flag_false', [cond('Call.bNo', 'EqualTo', false)]);
is('record_there', [cond('Call.rCon', 'IsNull', false)]);
is('field_equal', [cond('Call.rCon.Title', 'EqualTo', 'chief')]);
is('flag_blank', [cond('Call.rCon.DoNotCall', 'EqualTo', false)]);
is('cases_empty', [cond('Call.rCases', 'IsEmpty', true)]);
given('loop_words', word, [{ loops: [{ name: 'A', collectionReference: 'Call.lWords', iterationOrder: 'Desc', nextValueConnector: 'B' }] }, assign('B', [item('vOut', ref('A'), 'Add')], 'A')]);
given('loop_cases', word, [{ loops: [{ name: 'A', collectionReference: 'Call.rCases', iterationOrder: 'Asc', nextValueConnector: 'B' }] }, assign('B', [item('vOut', ref('A.Subject'), 'Add')], 'A')]);
const stored = (name: string, parts: readonly object[], after = '') => given(name, word, parts, { full: go("'vHow' => 'full'", 'vOut', '', after) });
const make = (name: string, from: string, then: string) => ({ name, inputReference: from, connector: then });
const contacts = "for (Contact k : [SELECT LastName, Title FROM Contact ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Title);";
stored('create_id', [{ recordCreates: [make('A', 'Call.rCon', 'B')] }, { decisions: [{ name: 'B', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('Call.rCon.Id', 'IsNull', false)], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'has id')])], contacts);
stored('create_twice', [{ recordCreates: [make('A', 'Call.rCon', 'B'), make('B', 'Call.rCon', 'C')] }, assign('C', [item('vOut', 'twice')])], contacts);
stored('create_update', [{ recordCreates: [make('A', 'Call.rCon', 'B')] }, { recordUpdates: [{ name: 'B', inputReference: 'Call.rCon', connector: 'C' }] }, assign('C', [item('vOut', 'updated')])], contacts);
stored('create_delete', [{ recordCreates: [make('A', 'Call.rCon', 'B')] }, { recordDeletes: [{ name: 'B', inputReference: 'Call.rCon', connector: 'C' }] }, assign('C', [item('vOut', 'deleted')])], contacts);
stored('create_cases', [{ recordCreates: [make('A', 'Call.rCases', 'B')] }, { loops: [{ name: 'B', collectionReference: 'Call.rCases', iterationOrder: 'Asc', nextValueConnector: 'C' }] }, { decisions: [{ name: 'C', defaultConnector: 'B', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('B.Id', 'IsNull', false)], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'id;', 'Add')], 'B')], 'Hq_T.say(\'\' + [SELECT COUNT() FROM Case]);');
const never = (name: string, out: object, parts: readonly object[]) => ask(185, `P_never_${name}`, [v('vHow', 'String'), out, start('D'), { decisions: [{ name: 'D', defaultConnector: 'A', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vHow', 'EqualTo', 'call')], connector: 'Call' }] }] }, { subflows: [calls('full', 'A')] }, ...parts], { skipped: go("'vHow' => 'no'") });
never('word', v('vOut', 'String', { value: 'filled' }), [assign('A', [item('vOut', ref('Call.tWord'))])]);
never('cases', rec('vOut', 'Case', { isCollection: true }), [assign('A', [item('vOut', ref('Call.rCases'))])]);
never('number_null', v('vOut', 'String', { value: 'no' }), [{ decisions: [{ name: 'A', defaultConnectorLabel: 'n', rules: [{ name: 'S', conditionLogic: 'and', conditions: [cond('Call.nBig', 'IsNull', true)], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'null')])]);
ask(185, 'P_again', [v('vHow', 'String'), v('vOut', 'String'), start('Call'), { subflows: [calls('full', 'A'), calls('idle', 'B', 'Other'), calls(ref('vHow'), 'C', 'Third')] }, template('T', '{!Call.tWord},{!Other.tWord},{!Third.rCon.LastName}'), assign('A', [item('vOut', '')], 'Other'), assign('B', [item('vOut', '')], 'Third'), assign('C', [item('vOut', ref('T'))])], { three: go("'vHow' => 'last'") });
const passed = child(185, 'Taker', [v('iWord', 'String'), rec('iCon', 'Contact'), v('oSeen', 'String'), start('A'), assign('A', [item('oSeen', ref('iWord'), 'Add'), item('oSeen', ref('iCon.LastName'), 'Add')])]);
ask(185, 'P_passed_on', [v('vHow', 'String'), v('vOut', 'String'), start('Call'), { subflows: [calls(ref('vHow'), 'Next'), { name: 'Next', flowName: passed, storeOutputAutomatically: true, inputAssignments: [{ name: 'iWord', value: ref('Call.tWord') }, { name: 'iCon', value: ref('Call.rCon') }], connector: 'A' }] }, assign('A', [item('vOut', ref('Next.oSeen'))])], how);
