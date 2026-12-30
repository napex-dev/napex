// What an assignment does to a collection (#179).
import { FAULT, ask, assign, item, list, rec, ref, start, v } from '../ask.ts';
import { go, loopOver, three } from '../fixtures.ts';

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

const found = (object: string, all: boolean, then: string, field = 'Site') => ({ recordLookups: [{ name: 'G', object, getFirstRecordOnly: !all, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field, operator: 'EqualTo', value: ref('vText') }], sortField: object === 'Account' ? 'Name' : 'LastName', sortOrder: 'Asc', connector: then }] });
const two = "'vRows' => new List<Account>{new Account(Name = 'a'), new Account(Name = 'b')}";
const loopVars = [rec('vRows', 'Account', { isCollection: true }), rec('vNew', 'Account', { isCollection: true }), v('vCount', 'Number', { scale: 0 })];
const loopRuns = { two: go(two, 'vNew,vRows'), same: go("'vRows' => new List<Account>{new Account(Name = 'a'), new Account(Name = 'a')}", 'vNew'), empty: go("'vRows' => new List<Account>()", 'vNew'), nothing: go('', 'vNew') };
for (const [n, items] of [
  ['Item', [item('vNew', ref('L'), 'Add')]], ['Item_change', [item('vNew', ref('L'), 'Add'), item('L.Name', 'late')]], ['Item_twice', [item('vNew', ref('L'), 'Add'), item('vNew', ref('L'), 'Add')]],
  ['Item_change_between', [item('vNew', ref('L'), 'Add'), item('L.Name', 'late'), item('vNew', ref('L'), 'Add')]], ['Item_start', [item('vNew', ref('L'), 'AddAtStart')]],
] as const)
  ask(179, `Loop_${n}`, [...loopVars, start('L'), ...loopOver([assign('In', items, 'L')])], loopRuns);
const foundRuns = { found: go("'vText' => 'hq'", 'vRows,vCount', three), one: go("'vText' => 'other', 'vRows' => new List<Account>{new Account(Name = 'z')}", 'vRows,vCount', three), none: go("'vText' => 'nope', 'vRows' => new List<Account>{new Account(Name = 'z')}", 'vRows,vCount', three), noneNoList: go("'vText' => 'nope'", 'vRows,vCount', three) };
const counting = item('vCount', ref('vRows'), 'AssignCount');
for (const all of [false, true]) for (const [n, items] of [
  ['add', [item('vRows', ref('G'), 'Add'), counting]], ['twice', [item('vRows', ref('G'), 'Add'), item('vRows', ref('G'), 'Add'), counting]], ['start', [item('vRows', ref('G'), 'AddAtStart'), counting]],
  ...(all ? [] : [['change', [item('vRows', ref('G'), 'Add'), item('G.Name', 'late'), item('vRows', ref('G'), 'Add'), counting]] as const]),
] as const)
  ask(179, `Found_${all ? 'all' : 'one'}_${n}`, [rec('vRows', 'Account', { isCollection: true }), v('vText', 'String'), v('vCount', 'Number', { scale: 0 }), start('G'), found('Account', all, 'A'), assign('A', items)], foundRuns);
const saved = "for (Account x : [SELECT Name, Site, Description FROM Account ORDER BY Name, Site]) Hq_T.say(x.Name + ' ' + x.Site + ' ' + x.Description);";
for (const caught of [false, true]) {
  const x = caught ? { faultConnector: 'Fault' } : {}, n = caught ? '_caught' : '';
  const tail = [v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])];
  const save = (kind: 'recordCreates' | 'recordUpdates') => ({ [kind]: [{ name: 'Do', inputReference: 'vNew', connector: 'After', ...x }] });
  ask(179, `Update_collected${n}`, [rec('vNew', 'Account', { isCollection: true }), v('vText', 'String'), ...tail, start('G'), found('Account', true, 'L'), { loops: [{ name: 'L', collectionReference: 'G', iterationOrder: 'Asc', nextValueConnector: 'In', noMoreValuesConnector: 'Do' }] }, assign('In', [item('L.Description', 'collected'), item('vNew', ref('L'), 'Add')], 'L'), save('recordUpdates')], {
    two: go("'vText' => 'hq'", 'vOut,vMsg', three, saved), none: go("'vText' => 'nope'", 'vOut,vMsg', three, saved),
  });
  ask(179, `Update_twice${n}`, [rec('vNew', 'Account', { isCollection: true }), v('vText', 'String'), ...tail, start('G'), found('Account', false, 'A'), assign('A', [item('G.Description', 'first'), item('vNew', ref('G'), 'Add'), item('G.Description', 'second'), item('vNew', ref('G'), 'Add')], 'Do'), save('recordUpdates')], { found: go("'vText' => 'hq'", 'vOut,vMsg,vNew', three, saved) });
  ask(179, `Create_twice${n}`, [rec('vNew', 'Account', { isCollection: true }), rec('vOne', 'Account'), ...tail, start('A'), assign('A', [item('vOne.Name', 'hq new'), item('vNew', ref('vOne'), 'Add'), item('vNew', ref('vOne'), 'Add')], 'Do'), save('recordCreates')], { run: go('', 'vOut,vMsg,vNew,vOne', '', saved) });
  ask(179, `Create_collected${n}`, [rec('vRows', 'Account', { isCollection: true }), rec('vNew', 'Account', { isCollection: true }), ...tail, start('L'), ...loopOver([assign('In', [item('vNew', ref('L'), 'Add')], 'L')], { noMoreValuesConnector: 'Do' }), save('recordCreates')], {
    two: go(two, 'vOut,vMsg,vNew', '', saved), empty: go("'vRows' => new List<Account>()", 'vOut,vMsg,vNew', '', saved),
  });
  for (const kind of ['recordCreates', 'recordUpdates'] as const)
    ask(179, `${kind.slice(6)}_nothing_added${n}`, [rec('vNew', 'Account', { isCollection: true }), rec('vOne', 'Account'), ...tail, start('A'), assign('A', [item('vNew', ref('vOne'), 'Add')], 'Do'), save(kind)], { run: go('', 'vOut,vMsg,vNew', '', saved) });
}
ask(179, 'Contacts', [rec('vRows', 'Contact', { isCollection: true }), v('vText', 'String'), v('vCount', 'Number', { scale: 0 }), start('G'), found('Contact', true, 'L', 'Department'), { loops: [{ name: 'L', collectionReference: 'G', iterationOrder: 'Desc', nextValueConnector: 'In' }] }, assign('In', [item('vRows', ref('L'), 'Add'), counting], 'L')], {
  two: go("'vText' => 'd'", 'vRows,vCount', "insert new List<Contact>{new Contact(LastName = 'a', Department = 'd'), new Contact(LastName = 'b', Department = 'd')};"),
});
