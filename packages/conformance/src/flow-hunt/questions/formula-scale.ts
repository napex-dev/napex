// Where a number formula takes on its scale: values it rounds up, down, from a tie and to zero, read by each part of a flow (#183).
import { ask, assign, child, cond, formula, item, rec, ref, set, start, template, v } from '../ask.ts';
import { clean, go } from '../fixtures.ts';

const row = [rec('vRow', 'Sb_UiData__c')];
const intoField = (field: string): [readonly object[], string] => [[...row, start('A'), assign('A', [item(`vRow.${field}`, ref('Fx'))])], go("'vRow' => new Sb_UiData__c()", 'vRow')];
const met = (operator: string, value: string): [readonly object[], string] => [
  [v('vOut', 'String', { value: 'no' }), start('D'), { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('Fx', operator, { numberValue: value })], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')])],
  go(),
];
const kid = child(183, 'Fs_Kid', [v('vIn', 'Number', { scale: 6 }), v('vOut', 'Number', { scale: 6 }), start('A'), assign('A', [item('vOut', ref('vIn'))])]);

for (const type of ['Number', 'Currency'])
  for (const [expression, exact, rounded] of [['1.2366', '1.2366', '1.24'], ['1.2344', '1.2344', '1.23'], ['1.125', '1.125', '1.13'], ['0 - 1.125', '-1.125', '-1.13'], ['2.996', '2.996', '3'], ['0 - 0.003', '-0.003', '0']] as const) {
    const readers: Record<string, [readonly object[], string]> = {
      Var: [set('Number', ref('Fx'), { scale: 6 }), go()],
      Money: [set('Currency', ref('Fx'), { scale: 6 }), go()],
      Text: [set('String', ref('Fx')), go()],
      Field: intoField('Ratio__c'),
      Int: [[rec('vRow', 'Account'), start('A'), assign('A', [item('vRow.NumberOfEmployees', ref('Fx'))])], go("'vRow' => new Account()", 'vRow')],
      Exact: met('EqualTo', exact),
      Rounded: met('EqualTo', rounded),
      Add: [[v('vOut', 'Number', { scale: 6 }), start('A'), assign('A', [item('vOut', ref('Fx'), 'Add')])], go("'vOut' => 0")],
      Template: [[template('Tx', '[{!Fx}]'), v('vOut', 'String'), start('A'), assign('A', [item('vOut', ref('Tx'))])], go()],
      Other: [[formula('Gx', 'Number', '{!Fx} * 100', { scale: 6 }), ...set('Number', ref('Gx'), { scale: 6 })], go()],
      Sub: [[v('vOut', 'Number', { scale: 6 }), start('Kid'), { subflows: [{ name: 'Kid', flowName: kid, inputAssignments: [{ name: 'vIn', value: ref('Fx') }], outputAssignments: [{ name: 'vOut', assignToReference: 'vOut' }] }] }], go()],
    };
    for (const [reader, [parts, run]] of Object.entries(readers)) ask(183, `Fs_${type.slice(0, 3)}_${clean(exact)}${exact.startsWith('-') ? 'n' : ''}_${reader}`, [formula('Fx', type, expression, { scale: 2 }), ...parts], { run });
  }

for (const type of ['Number', 'Currency'])
  for (const [n, expression, scale] of [['Half', '2.5', 2], ['Whole', '3', 2], ['Zeros', '3.00', 2], ['Quotient', '5 / 2', 3], ['Thousand', '10000000', 1], ['None', '3.7', 0]] as const)
    for (const [reader, [parts, run]] of Object.entries({ Field: intoField('Ratio__c'), Money: intoField('Money__c'), Var: [set('Number', ref('Fx'), { scale: 6 }), go()] as [readonly object[], string] }))
      ask(183, `Fs_${type.slice(0, 3)}_${n}_${reader}`, [formula('Fx', type, expression, { scale }), ...parts], { run });

for (const type of ['Number', 'Currency'])
  for (const [n, expression, rounded] of [['Third', '5 / 3', '1.67'], ['Down', '1.2344', '1.23'], ['Whole', '2.996', '3'], ['Zero', '0 - 0.003', '0']] as const) {
    ask(183, `Fs_${type.slice(0, 3)}_${n}_InText`, [formula('Fx', type, expression, { scale: 2 }), formula('Gx', 'String', 'TEXT({!Fx})'), ...set('String', ref('Gx'))], { run: go() });
    ask(183, `Fs_${type.slice(0, 3)}_${n}_InTest`, [formula('Fx', type, expression, { scale: 2 }), formula('Gx', 'Boolean', `{!Fx} = ${rounded}`), ...set('Boolean', ref('Gx'))], { run: go() });
  }

for (const [n, value] of [['num', { numberValue: '5.50' }], ['long', { numberValue: '-1234.5675' }], ['yes', { booleanValue: true }], ['day', { dateValue: '2030-02-03' }], ['moment', { dateTimeValue: '2030-02-03T15:45:00.000Z' }]] as const)
  for (const [held, given] of [['some', "Description = 'was '"], ['none', '']] as const)
    ask(183, `Fs_AddLit_${n}_${held}`, [rec('vRow', 'Task'), start('A'), assign('A', [item('vRow.Description', value, 'Add')])], { run: go(`'vRow' => new Task(${given})`, 'vRow') });
