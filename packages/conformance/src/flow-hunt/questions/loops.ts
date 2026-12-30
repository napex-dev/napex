// Loops and the caller's records (#250, #251, #252).
import { ask, assign, item, list, rec, ref, start, v } from '../ask.ts';
import { go, loopOver } from '../fixtures.ts';

const callers = "Account one = new Account(Name = 'a'); List<Account> rows = new List<Account>{one, new Account(Name = 'b')};";
const seen = "Hq_T.say('caller ' + Hq_T.show(rows)); List<Account> back = (List<Account>) iv.getVariableValue('vRows'); Hq_T.say('same list ' + (back === rows) + ', same first ' + (back != null && !back.isEmpty() && back[0] === rows[0]));";
const callerRuns = { two: `${callers} Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vRows' => rows}, 'vRows,vOut,vCur'); ${seen}`, empty: `List<Account> rows = new List<Account>(); Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vRows' => rows}, 'vRows,vOut,vCur'); Hq_T.say('size ' + rows.size());`, nothing: go('', 'vRows,vOut,vCur') };
const loopVars = [rec('vRows', 'Account', { isCollection: true }), rec('vCur', 'Account'), v('vOut', 'String')];
ask(250, 'Write_item', [...loopVars, start('L'), ...loopOver([assign('In', [item('L.Name', 'changed')], 'L')])], callerRuns);
ask(250, 'Write_item_and_read', [...loopVars, start('L'), ...loopOver([assign('In', [item('L.Name', 'changed'), item('vOut', ref('L.Name'), 'Add')], 'L')])], callerRuns);
ask(250, 'Write_item_add_back', [...loopVars, rec('vNew', 'Account', { isCollection: true }), start('L'), ...loopOver([assign('In', [item('L.Name', 'changed'), item('vNew', ref('L'), 'Add')], 'L')], { noMoreValuesConnector: 'Back' }), assign('Back', [item('vRows', ref('vNew'))])], callerRuns);
ask(251, 'Create_list', [...loopVars, start('C'), { recordCreates: [{ name: 'C', inputReference: 'vRows' }] }], callerRuns);
ask(251, 'Create_one', [rec('vRow', 'Account'), start('C'), { recordCreates: [{ name: 'C', inputReference: 'vRow' }] }], { one: go("'vRow' => a", 'vRow', "Account a = new Account(Name = 'a');", "Hq_T.say('caller Id is null ' + (a.Id == null));") });
for (const order of ['Asc', 'Desc']) for (const write of [false, true])
  ask(252, `${order}${write ? '_write' : ''}`, [...loopVars, start('L'), ...loopOver([assign('In', [item('vOut', ref('vCur.Name'), 'Add'), ...(write ? [item('vCur.Name', 'w')] : [])], 'L')], { assignNextValueToReference: 'vCur', iterationOrder: order, noMoreValuesConnector: 'End' }), assign('End', [item('vOut', '|', 'Add')])], callerRuns);
ask(252, 'Texts', [list('vTexts', 'String'), v('vText', 'String'), v('vOut', 'String'), start('L'), { loops: [{ name: 'L', collectionReference: 'vTexts', assignNextValueToReference: 'vText', iterationOrder: 'Asc', nextValueConnector: 'In' }] }, assign('In', [item('vOut', ref('vText'), 'Add')], 'L')], { two: go("'vTexts' => new List<String>{'a', 'b'}, 'vText' => 'start'", 'vOut,vText'), empty: go("'vTexts' => new List<String>(), 'vText' => 'start'", 'vOut,vText'), withNull: go("'vTexts' => new List<String>{'a', null}", 'vOut,vText') });
