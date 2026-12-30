// Formulas over variables, loop items and constants (#181).
import { ask, assign, formula, item, list, rec, ref, set, start, v } from '../ask.ts';
import { go, D10, loopOver } from '../fixtures.ts';

const kinds: Record<string, [string, string]> = { vText: ['String', "'ab'"], vNum: ['Number', '12.5'], vMoney: ['Currency', '12.5'], vDay: ['Date', D10], vAt: ['DateTime', 'Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7)'], vYes: ['Boolean', 'true'] };
const everyVar = Object.entries(kinds).map(([n, [t]]) => v(n, t, t === 'Number' || t === 'Currency' ? { scale: 2 } : {}));
const filled = Object.entries(kinds).map(([n, [, x]]) => `'${n}' => ${x}`).join(', ');
const fx: [string, string, string][] = [
  ['text', 'String', '"[" & {!vText} & "]"'], ['text_blank', 'Boolean', 'ISBLANK({!vText})'], ['text_len', 'Number', 'LEN({!vText})'], ['text_null', 'Boolean', 'ISNULL({!vText})'], ['text_eq', 'Boolean', '{!vText} = ""'], ['text_upper', 'String', 'UPPER({!vText})'],
  ['num_plus', 'Number', '{!vNum} + 1'], ['num_text', 'String', 'TEXT({!vNum})'], ['num_blank', 'Boolean', 'ISBLANK({!vNum})'], ['num_eq0', 'Boolean', '{!vNum} = 0'], ['num_value', 'Number', 'BLANKVALUE({!vNum}, 7)'],
  ['money_text', 'String', 'TEXT({!vMoney})'], ['money_times', 'Currency', '{!vMoney} * 2'], ['money_blank', 'Boolean', 'ISBLANK({!vMoney})'],
  ['day_plus', 'Date', '{!vDay} + 1'], ['day_text', 'String', 'TEXT({!vDay})'], ['day_year', 'Number', 'YEAR({!vDay})'], ['day_blank', 'Boolean', 'ISBLANK({!vDay})'], ['day_less', 'Boolean', '{!vDay} < DATE(2030, 1, 1)'],
  ['at_text', 'String', 'TEXT({!vAt})'], ['at_day', 'Date', 'DATEVALUE({!vAt})'], ['at_plus', 'DateTime', '{!vAt} + 1'], ['at_blank', 'Boolean', 'ISBLANK({!vAt})'],
  ['yes_if', 'String', 'IF({!vYes}, "y", "n")'], ['yes_not', 'Boolean', 'NOT({!vYes})'], ['yes_text', 'String', 'TEXT({!vYes})'], ['yes_eq', 'Boolean', '{!vYes} = false'],
  ['row_name', 'String', '"[" & {!vRow.Name} & "]"'], ['row_num', 'Number', '{!vRow.NumberOfEmployees} + 1'], ['row_pick', 'String', 'TEXT({!vRow.Industry})'], ['row_pick_is', 'Boolean', 'ISPICKVAL({!vRow.Industry}, "Banking")'], ['row_parent', 'String', '{!vRow.Parent.Name}'], ['row_blank', 'Boolean', 'ISBLANK({!vRow.Phone})'],
  ['const_text', 'String', '{!cText} & "!"'], ['const_num', 'Number', '{!cNum} * 2'], ['mixed', 'String', '{!vText} & TEXT({!vNum}) & TEXT({!vDay})'], ['other_case', 'String', '{!VTEXT} & "x"'],
];
for (const [n, type, expression] of fx)
  ask(181, n, [...everyVar, rec('vRow', 'Account'), { constants: [{ name: 'cText', dataType: 'String', value: 'const' }, { name: 'cNum', dataType: 'Number', value: 2.5 }] }, formula('Fx', type, expression), ...set(type, ref('Fx'), type === 'Number' || type === 'Currency' ? { scale: 4 } : {})], {
    filled: go(`${filled}, 'vRow' => new Account(Name = 'acme', NumberOfEmployees = 5, Industry = 'Banking', Phone = '1')`),
    emptyRow: go("'vRow' => new Account()"),
    nothing: go(),
  });
for (const [n, expression] of [['name', '{!L.Name} & "/"'], ['num', 'TEXT({!L.NumberOfEmployees} + 1) & "/"'], ['blank', 'IF(ISBLANK({!L.Phone}), "b", "f")'], ['pick', 'TEXT({!L.Industry}) & "/"']])
  ask(181, `loop_${n}`, [rec('vRows', 'Account', { isCollection: true }), v('vOut', 'String'), start('L'), formula('Fx', 'String', expression!), ...loopOver([assign('In', [item('vOut', ref('Fx'), 'Add')], 'L')])], {
    two: go(`'vRows' => new List<Account>{new Account(Name = 'a', NumberOfEmployees = 1, Phone = '1', Industry = 'Banking'), new Account(Name = 'b')}`), nothing: go(),
  });

const dayRuns = { filled: go(`'vDay' => ${D10}`), nothing: go() };
for (const [n, expression] of [['plain', '{!vDay}'], ['plus', '{!vDay} + 1'], ['half', '{!vDay} + 0.5'], ['value', 'DATETIMEVALUE({!vDay})'], ['value_plus', 'DATETIMEVALUE({!vDay}) + 1'], ['if_blank', 'IF(ISBLANK({!vDay}), NOW(), DATETIMEVALUE({!vDay}))'], ['blank_value', 'DATETIMEVALUE(BLANKVALUE({!vDay}, DATE(2000, 1, 1)))'], ['text', 'DATETIMEVALUE(TEXT({!vDay}) & " 05:06:07")']])
  ask(181, `at_of_day_${n}`, [v('vDay', 'Date'), formula('Fx', 'DateTime', expression!), ...set('DateTime', ref('Fx'))], dayRuns);
const texts = { three: go("'vTexts' => new List<String>{'a', '', null}", 'vOut'), two: go("'vTexts' => new List<String>{'Bc', 'd e'}", 'vOut'), empty: go("'vTexts' => new List<String>()", 'vOut'), nothing: go('', 'vOut') };
for (const [n, expression] of [['plain', '"[" & {!NAME} & "]"'], ['bare', '{!NAME}'], ['upper', 'UPPER({!NAME}) & "/"'], ['blank', 'IF(ISBLANK({!NAME}), "b", "f") & TEXT(LEN({!NAME})) & "/"'], ['equals', 'IF({!NAME} = "a", "yes", "no") & "/"']])
  for (const by of ['loop', 'var'])
    ask(181, `over_texts_${n}_${by}`, [list('vTexts', 'String'), v('vText', 'String'), v('vOut', 'String'), start('L'), formula('Fx', 'String', expression!.replaceAll('NAME', by === 'loop' ? 'L' : 'vText')),
      { loops: [{ name: 'L', collectionReference: 'vTexts', ...(by === 'var' && { assignNextValueToReference: 'vText' }), iterationOrder: 'Asc', nextValueConnector: 'In' }] }, assign('In', [item('vOut', ref('Fx'), 'Add')], 'L')], texts);
const numbers = { minus: go("'vNum' => -0.5"), round: go("'vNum' => 7"), big: go("'vNum' => 1234567.891"), nothing: go() };
for (const scale of [0, 2]) for (const [n, type, expression] of [['number', 'Number', '{!vNum} * 3'], ['text', 'String', '"n=" & TEXT({!vNum})']])
  ask(181, `scale_${scale}_${n}`, [v('vNum', 'Number', { scale }), formula('Fx', type!, expression!), ...set(type!, ref('Fx'), type === 'Number' ? { scale: 4 } : {})], numbers);

const D = 'Date.newInstance(2027, 12, 31)';
const proveDays = { late: go(`'vDay' => ${D}`), old: go("'vDay' => Date.newInstance(1899, 2, 28)"), none: go("'vDay' => null") };
for (const [n, expression] of [['minus', 'DATETIMEVALUE({!vDay}) - 7.25'], ['upper', 'DATETIMEVALUE({!VDAY}) + 2'], ['other', 'DATETIMEVALUE(BLANKVALUE({!vDay}, {!vDay2})) + 0.5'], ['nulltext', 'IF(ISNULL({!vDay}), DATETIMEVALUE("2001-02-03 04:05:06"), DATETIMEVALUE({!vDay}))']])
  ask(181, `proof_day_${n}`, [v('vDay', 'Date'), v('vDay2', 'Date', { value: { dateValue: '2030-06-01' } }), formula('Fx', 'DateTime', expression!), ...set('DateTime', ref('Fx'))], proveDays);
ask(181, 'proof_day_inner', [v('vDay', 'Date'), formula('In', 'DateTime', 'DATETIMEVALUE({!vDay}) + 1'), formula('Fx', 'DateTime', '{!In} + 1'), ...set('DateTime', ref('Fx'))], proveDays);
ask(181, 'proof_day_queried', [v('vDay', 'Date'), formula('Fx', 'DateTime', 'DATETIMEVALUE({!vDay}) + 1'), v('vOut', 'DateTime'), start('G'), { recordLookups: [{ name: 'G', object: 'Opportunity', filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: 'hqp' }], outputAssignments: [{ assignToReference: 'vDay', field: 'CloseDate' }], connector: 'A' }] }, assign('A', [item('vOut', ref('Fx'))])], {
  found: go('', 'vOut', "insert new Opportunity(Name = 'hqp', StageName = 'Prospecting', CloseDate = Date.newInstance(2028, 2, 29));"), lost: go(),
});

const nums = { zero: go("'vA' => 0, 'vB' => 3"), round: go("'vA' => 100, 'vB' => 40"), frac: go("'vA' => 1000.50, 'vB' => -8"), tiny: go("'vA' => 0.000001, 'vB' => 0.5"), one: go("'vB' => 2"), none: go() };
const two = [v('vA', 'Number', { scale: 6 }), v('vB', 'Number', { scale: 3 })];
for (const [n, type, expression] of [['sum', 'Number', '{!vA} + {!vB}'], ['div', 'Number', '{!vA} / 3 + {!vB}'], ['blankvalue', 'Number', 'BLANKVALUE({!vA}, -2) * {!vB}'], ['text', 'String', '"a" & TEXT({!vA}) & "b" & TEXT({!vB})'], ['text_div', 'String', 'TEXT({!vA} / 8)'], ['text_round', 'String', 'TEXT(ROUND({!vA}, 1))'], ['if_blank', 'String', 'IF(ISBLANK({!vA}), "none", TEXT({!vA} * 10))']])
  ask(181, `proof_num_${n}`, [...two, formula('Fx', type!, expression!), ...set(type!, ref('Fx'), type === 'Number' ? { scale: 4 } : {})], nums);
ask(181, 'proof_num_assigned', [v('vA', 'Number', { scale: 0, value: 20 }), v('vB', 'Number', { scale: 2 }), formula('Fx', 'String', 'TEXT({!vA}) & "/" & TEXT({!vB})'), v('vOut', 'String'), start('S'), assign('S', [item('vA', 80, 'Add'), item('vB', 2.5, 'Add')], 'A'), assign('A', [item('vOut', ref('Fx'))])], {
  defaults: go(), given: go("'vA' => 900, 'vB' => 7.5"),
});
ask(181, 'proof_num_queried', [v('vA', 'Number', { scale: 0 }), v('vB', 'Number', { scale: 2 }), formula('Fx', 'String', 'TEXT({!vA}) & "/" & TEXT({!vB} + 1)'), v('vOut', 'String'), start('G'), { recordLookups: [{ name: 'G', object: 'Account', filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: 'hqp' }], outputAssignments: [{ assignToReference: 'vA', field: 'NumberOfEmployees' }, { assignToReference: 'vB', field: 'AnnualRevenue' }], connector: 'A' }] }, assign('A', [item('vOut', ref('Fx'))])], {
  found: go('', 'vOut', "insert new Account(Name = 'hqp', Site = 'hqp', NumberOfEmployees = 200, AnnualRevenue = 3000);"), blank: go('', 'vOut', "insert new Account(Name = 'hqp', Site = 'hqp');"),
});

const words = { empty: go("'vS' => ''"), space: go("'vS' => ' '"), word: go("'vS' => 'Zed'"), none: go("'vS' => null"), unset: go() };
for (const [n, type, expression] of [['join', 'String', '{!vS} & {!vS}'], ['len', 'Number', 'LEN({!vS}) + 1'], ['null', 'Boolean', 'ISNULL({!vS})'], ['blank', 'Boolean', 'ISBLANK({!vS})'], ['eq', 'Boolean', '{!vS} = "Zed"'], ['ne', 'Boolean', '{!vS} <> "Zed"'], ['begins', 'Boolean', 'BEGINS({!vS}, "Z")'], ['contains', 'Boolean', 'CONTAINS("Zed", {!vS})'], ['value', 'String', 'BLANKVALUE({!vS}, "other") & "."'], ['sub', 'String', '"<" & SUBSTITUTE({!vS}, "Z", "z") & ">"'], ['date', 'Date', 'DATEVALUE({!vS})'], ['num', 'Number', 'VALUE({!vS})']]) {
  const { word, ...blank } = words;
  ask(181, `proof_str_${n}`, [v('vS', 'String'), formula('Fx', type!, expression!), ...set(type!, ref('Fx'), type === 'Number' ? { scale: 4 } : {})], n === 'date' || n === 'num' ? blank : words);
}
ask(181, 'proof_str_default', [v('vS', 'String', { value: '' }), formula('Fx', 'String', '"<" & {!vS} & ">"'), ...set('String', ref('Fx'))], { unset: go() });

const lists = { mixed: go("'vRows' => new List<String>{'', 'q r', null, 'Zed'}", 'vOut'), one: go("'vRows' => new List<String>{null}", 'vOut') };
for (const [n, expression, order] of [['desc', '{!L} & ";"', 'Desc'], ['both', '{!L} & "-" & {!vS} & ";"', 'Asc'], ['same', 'IF({!L} = {!vS}, "s", "d") & ";"', 'Asc'], ['mid', '"<" & MID({!L}, 1, 2) & ">"', 'Desc']])
  ask(181, `proof_item_${n}`, [list('vRows', 'String'), v('vS', 'String'), v('vOut', 'String'), start('L'), formula('Fx', 'String', expression!), ...loopOver([assign('In', [item('vOut', ref('Fx'), 'Add')], 'L')], { iterationOrder: order })], lists);
ask(181, 'proof_item_inner', [list('vRows', 'String'), v('vOut', 'String'), start('L'), formula('In1', 'String', '"(" & {!L} & ")"'), formula('Fx', 'String', 'UPPER({!In1})'), ...loopOver([assign('In', [item('vOut', ref('Fx'), 'Add')], 'L')])], lists);
