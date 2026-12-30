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
