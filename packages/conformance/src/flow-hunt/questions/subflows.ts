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
