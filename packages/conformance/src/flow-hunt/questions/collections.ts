// What an assignment does to a collection (#179).
import { ask, assign, item, list, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const A = (n: string) => `new Account(Name = '${n}')`;
const both = [rec('vOne', 'Account'), rec('vRows', 'Account', { isCollection: true }), rec('vMore', 'Account', { isCollection: true }), list('vTexts', 'String'), v('vText', 'String'), v('vCount', 'Number', { scale: 0 })];
const rowRuns = {
  filled: go(`'vOne' => ${A('one')}, 'vRows' => new List<Account>{${A('a')}, ${A('b')}}, 'vMore' => new List<Account>{${A('c')}}`, 'vRows,vOne,vCount'),
  emptyList: go(`'vOne' => ${A('one')}, 'vRows' => new List<Account>(), 'vMore' => new List<Account>()`, 'vRows,vOne,vCount'),
  nothing: go('', 'vRows,vOne,vCount'),
};
for (const op of ['Add', 'AddAtStart', 'AddItem', 'RemoveFirst', 'RemoveAll', 'RemoveBeforeFirst', 'RemoveAfterFirst', 'Subtract'])
  ask(179, `Row_${op}`, [...both, start('A'), assign('A', [item('vRows', ref('vOne'), op)])], rowRuns);
for (const op of ['Add', 'AddAtStart', 'RemoveAll', 'RemoveUncommon', 'Assign'])
  ask(179, `Rows_${op}`, [...both, start('A'), assign('A', [item('vRows', ref('vMore'), op)])], rowRuns);
for (const op of ['Add', 'AddAtStart', 'RemoveFirst', 'RemoveAll', 'RemoveUncommon', 'RemoveBeforeFirst', 'RemoveAfterFirst']) {
  ask(179, `Text_${op}`, [...both, start('A'), assign('A', [item('vTexts', ref('vText'), op)])], {
    there: go("'vTexts' => new List<String>{'a','b','c','b'}, 'vText' => 'b'", 'vTexts'), otherCase: go("'vTexts' => new List<String>{'a','b','c'}, 'vText' => 'B'", 'vTexts'),
    absent: go("'vTexts' => new List<String>{'a'}, 'vText' => 'z'", 'vTexts'), nothing: go("'vTexts' => new List<String>{'a'}", 'vTexts'), noList: go("'vText' => 'b'", 'vTexts'),
  });
}
ask(179, 'AssignCount', [...both, start('A'), assign('A', [item('vCount', ref('vRows'), 'AssignCount')])], rowRuns);
ask(179, 'Twice_then_change', [...both, start('A'), assign('A', [item('vRows', ref('vOne'), 'Add'), item('vRows', ref('vOne'), 'Add'), item('vOne.Name', 'changed')])], rowRuns);
ask(179, 'Change_then_add_again', [...both, start('A'), assign('A', [item('vRows', ref('vOne'), 'Add'), item('vOne.Name', 'changed'), item('vRows', ref('vOne'), 'Add')])], rowRuns);
ask(179, 'Add_itself', [...both, start('A'), assign('A', [item('vRows', ref('vRows'), 'Add')])], rowRuns);
ask(179, 'Caller_list', [...both, start('A'), assign('A', [item('vRows', ref('vOne'), 'Add')])], {
  kept: `Account one = ${A('one')}; List<Account> rows = new List<Account>{${A('a')}}; Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vOne' => one, 'vRows' => rows}, 'vRows'); Hq_T.say('caller list size = ' + rows.size()); List<Account> back = (List<Account>) iv.getVariableValue('vRows'); Hq_T.say('same list = ' + (back === rows)); Hq_T.say('same first = ' + (back[0] === rows[0])); Hq_T.say('same added = ' + (back[1] === one));`,
});
