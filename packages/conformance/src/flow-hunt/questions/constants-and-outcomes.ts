// Constants and decision outcomes (#196).
import { ask, assign, cond, formula, item, ref, set, start, template, test, v } from '../ask.ts';
import { go } from '../fixtures.ts';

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
