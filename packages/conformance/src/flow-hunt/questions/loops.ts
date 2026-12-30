// Loops and the caller's records (#250, #251, #252).
import { ask, assign, child, item, list, rec, ref, start, v } from '../ask.ts';
import { go, left, loopOver, three } from '../fixtures.ts';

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

const found = (then: string) => ({ recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: false, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: 'hq' }], sortField: 'Name', sortOrder: 'Asc', connector: then }] });
const overFound = (body: object, then: string) => [{ loops: [{ name: 'L', collectionReference: 'G', iterationOrder: 'Asc', nextValueConnector: 'In', noMoreValuesConnector: then }] }, body];
const stored = { two: go('', 'vOut', three, left) };
ask(250, 'Found_write_then_update', [v('vOut', 'String'), start('G'), found('L'), ...overFound(assign('In', [item('L.Description', 'looped')], 'L'), 'Do'), { recordUpdates: [{ name: 'Do', inputReference: 'G', connector: 'Read' }] }, { loops: [{ name: 'Read', collectionReference: 'G', iterationOrder: 'Asc', nextValueConnector: 'Say' }] }, assign('Say', [item('vOut', ref('Read.Description'), 'Add')], 'Read')], stored);
ask(250, 'Found_write_add_then_update', [v('vOut', 'String'), rec('vNew', 'Account', { isCollection: true }), start('G'), found('L'), ...overFound(assign('In', [item('L.Description', 'looped'), item('vNew', ref('L'), 'Add'), item('L.Description', 'late')], 'L'), 'Do'), { recordUpdates: [{ name: 'Do', inputReference: 'vNew' }] }], stored);
ask(250, 'Write_read_again', [...loopVars, start('L'), ...loopOver([assign('In', [item('L.Name', 'changed'), item('vOut', ref('L.Name'), 'Add')], 'L')], { noMoreValuesConnector: 'Again' }), { loops: [{ name: 'Again', collectionReference: 'vRows', iterationOrder: 'Desc', nextValueConnector: 'Say' }] }, assign('Say', [item('vOut', ref('Again.Name'), 'Add')], 'Again')], callerRuns);
const contacts = [rec('vRows', 'Contact', { isCollection: true }), v('vOut', 'String')];
ask(250, 'Contact_write', [...contacts, start('L'), ...loopOver([assign('In', [item('L.LastName', 'changed'), item('L.Department', 'set'), item('vOut', ref('L.Department'), 'Add')], 'L')])], {
  given: "List<Contact> rows = new List<Contact>{new Contact(LastName = 'a', Department = 'old'), new Contact(LastName = 'b')}; Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vRows' => rows}, 'vRows,vOut'); Hq_T.say('caller ' + Hq_T.show(rows));",
  lateAdd: "List<Contact> rows = new List<Contact>{new Contact(LastName = 'a')}; Flow.Interview iv = Flow.Interview.createInterview(F, new Map<String, Object>{'vRows' => rows}); rows.add(new Contact(LastName = 'late')); rows[0].LastName = 'edited'; iv.start(); Hq_T.say(Hq_T.show(iv.getVariableValue('vRows'))); Hq_T.say(String.valueOf(iv.getVariableValue('vOut'))); Hq_T.say('caller ' + Hq_T.show(rows));",
});
const ids = "Hq_T.say('caller ids ' + (one.Id != null) + ' ' + (rows[0].Id != null) + ' ' + (rows.size() > 1 && rows[1].Id != null));";
const given = "Contact one = new Contact(LastName = 'one'); List<Contact> rows = new List<Contact>{new Contact(LastName = 'a'), new Contact(LastName = 'b')};";
const handed = (then: string) => ({ given: `${given} Hq_T.go(F, new Map<String, Object>{'vOne' => one, 'vRows' => rows}, 'vOne,vRows,vNew,vOut'); ${ids} ${then} for (Contact k : [SELECT LastName, Department FROM Contact ORDER BY LastName, Department]) Hq_T.say(k.LastName + ' ' + k.Department);` });
const made = [rec('vOne', 'Contact'), rec('vRows', 'Contact', { isCollection: true }), rec('vNew', 'Contact', { isCollection: true }), v('vOut', 'String'), v('vMsg', 'String')];
const create = (name: string, inputReference: string, connector?: string) => ({ name, inputReference, ...(connector && { connector }) });
ask(251, 'Then_apex_inserts', [...made, start('A'), { recordCreates: [create('A', 'vOne', 'B'), create('B', 'vRows')] }], handed("try { insert one; insert rows; Hq_T.say('inserted'); } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); }"));
ask(251, 'Then_flow_updates', [...made, start('A'), { recordCreates: [create('A', 'vOne', 'Set')] }, assign('Set', [item('vOne.Department', 'updated'), item('vOut', ref('vOne.Id'))], 'U'), { recordUpdates: [create('U', 'vOne', 'B')] }, { recordCreates: [create('B', 'vRows', 'V')] }, { recordUpdates: [create('V', 'vRows')] }], handed(''));
ask(251, 'Collected', [...made, start('A'), assign('A', [item('vNew', ref('vOne'), 'Add')], 'B'), { recordCreates: [create('B', 'vNew')] }], handed(''));
const kid = child(251, 'Kid', [rec('vOne', 'Contact'), rec('vRows', 'Contact', { isCollection: true }), start('A'), { recordCreates: [create('A', 'vOne', 'B'), create('B', 'vRows')] }]);
ask(251, 'In_subflow', [...made, start('K'), { subflows: [{ name: 'K', flowName: kid, inputAssignments: [{ name: 'vOne', value: ref('vOne') }, { name: 'vRows', value: ref('vRows') }], outputAssignments: [{ name: 'vOne', assignToReference: 'vOne' }, { name: 'vRows', assignToReference: 'vRows' }] }] }], handed(''));
ask(251, 'Fails', [...made, start('A'), { recordCreates: [{ ...create('A', 'vRows'), faultConnector: 'Fault' }] }, assign('Fault', [item('vMsg', ref('$Flow.FaultMessage'))])], {
  oneBad: "Contact one = new Contact(LastName = 'one'); List<Contact> rows = new List<Contact>{new Contact(LastName = 'a'), new Contact()}; Hq_T.go(F, new Map<String, Object>{'vRows' => rows}, 'vRows,vMsg'); " + ids + " Hq_T.say('saved ' + [SELECT COUNT() FROM Contact]);",
});
