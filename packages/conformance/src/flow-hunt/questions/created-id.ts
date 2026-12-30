// The Id of the record that Create Records made (#182).
import { FAULT, ask, assign, child, cond, formula, item, list, on, rec, ref, start, template, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const makeAccount = (x = {}) => ({ recordCreates: [{ name: 'Make', object: 'Account', storeOutputAutomatically: true, inputAssignments: [{ field: 'Name', value: ref('vName') }], connector: 'Use', ...x }] });
const made = { made: go("'vName' => 'n'", 'vOut,vMsg'), fails: go("'vName' => null", 'vOut,vMsg') };
for (const [n, parts] of Object.entries({
  text: [assign('Use', [item('vOut', ref('Make'))])],
  template: [template('T', '[{!Make}]'), assign('Use', [item('vOut', ref('T'))])],
  formula: [formula('Fx', 'String', '"[" & {!Make} & "]" & TEXT(LEN({!Make}))'), assign('Use', [item('vOut', ref('Fx'))])],
  blank: [formula('Fx', 'String', 'IF(ISBLANK({!Make}), "blank", "filled")'), assign('Use', [item('vOut', ref('Fx'))])],
  field: [assign('Use', [item('vOut', ref('Make.Name'))])],
  condition: [{ decisions: [{ name: 'Use', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('Make', 'IsNull', true)], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'is null')])],
  lookup: [{ recordCreates: [{ name: 'Use', object: 'Contact', storeOutputAutomatically: true, inputAssignments: [{ field: 'LastName', value: 'k' }, { field: 'AccountId', value: ref('Make') }], connector: 'Get' }], recordLookups: [{ name: 'Get', object: 'Contact', filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('Use') }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'Say' }] }, assign('Say', [item('vOut', ref('Get.AccountId'))])],
})) for (const caught of [false, true])
  ask(182, `${n}${caught ? '_caught' : ''}`, [v('vName', 'String'), v('vOut', 'String'), v('vMsg', 'String'), start('Make'), makeAccount(caught ? { faultConnector: 'Fault' } : {}), ...(caught ? [FAULT('Use')] : []), ...parts], made);

const decide = (...conditions: object[]) => [{ decisions: [{ name: 'Use', defaultConnector: 'No', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions, connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')]), assign('No', [item('vOut', 'no')])];
const states = { ...made, skipped: go("'vName' => 'skip'", 'vOut,vMsg') };
const gate = { decisions: [{ name: 'Gate', defaultConnector: 'Make', defaultConnectorLabel: 'n', rules: [{ name: 'Skip', conditionLogic: 'and', conditions: [cond('vName', 'EqualTo', 'skip')], connector: 'Use' }] }] };
const reading = (name: string, parts: readonly object[]) => ask(182, name, [v('vName', 'String'), v('vOut', 'String'), v('vMsg', 'String'), start('Gate'), gate, makeAccount({ faultConnector: 'Fault' }), FAULT('Use'), ...parts], states);
const say = (value: unknown) => assign('Say', [item('vOut', value)]);
const getAccount = (field: string, operator: string) => ({ recordLookups: [{ name: 'Use', object: 'Account', filterLogic: 'and', filters: [{ field, operator, value: ref('Make') }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'Say' }] });

for (const [name, operator, right] of [
  ['equal', 'EqualTo', 'x'], ['not_equal', 'NotEqualTo', 'x'], ['equal_empty', 'EqualTo', ''], ['starts', 'StartsWith', '001'], ['ends', 'EndsWith', 'x'],
  ['contains', 'Contains', '001'], ['is_blank', 'IsBlank', true], ['is_not_blank', 'IsBlank', false], ['is_empty', 'IsEmpty', true], ['equal_true', 'EqualTo', true], ['equal_false', 'EqualTo', false], ['is_not_null', 'IsNull', false],
] as const) reading(`if_${name}`, decide(cond('Make', operator, right)));
reading('if_right', [v('vText', 'String', { value: 'x' }), ...decide(cond('vText', 'NotEqualTo', ref('Make')))]);
reading('if_itself', decide(cond('Make', 'EqualTo', ref('Make'))));
reading('if_formula', [formula('Fx', 'Boolean', 'ISBLANK({!Make})'), ...decide(cond('Fx', 'EqualTo', true))]);

reading('read_text', [assign('Use', [item('vOut', ref('Make'))])]);
reading('read_add', [assign('Use', [item('vOut', ref('Make'), 'Add')])]);
reading('read_boolean', [v('vFlag', 'Boolean'), assign('Use', [item('vFlag', ref('Make'))], 'Say'), say('set')]);
reading('read_list', [list('vIds', 'String'), assign('Use', [item('vIds', ref('Make'), 'Add')], 'In'), { loops: [{ name: 'L', collectionReference: 'vIds', iterationOrder: 'Asc', nextValueConnector: 'Say' }] }, assign('In', [item('vMsg', 'added')], 'L'), say(ref('L'))]);
reading('read_record', [rec('vCase', 'Case'), assign('Use', [item('vCase.AccountId', ref('Make'))], 'Say'), say(ref('vCase.AccountId'))]);
reading('read_field_text', [rec('vCase', 'Case'), assign('Use', [item('vCase.Subject', ref('Make'))], 'Say'), say(ref('vCase.Subject'))]);
reading('read_template', [template('T', '[{!Make}]'), assign('Use', [item('vOut', ref('T'))])]);
reading('read_formula', [formula('Fx', 'String', '"[" & {!Make} & "]"'), assign('Use', [item('vOut', ref('Fx'))])]);
reading('read_formula_in_formula', [formula('Fy', 'String', 'LEFT({!Make}, 3)'), formula('Fx', 'String', '{!Fy} & "."'), assign('Use', [item('vOut', ref('Fx'))])]);
reading('read_formula_beside_get', [{ recordLookups: [{ name: 'Got', object: 'Account', filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: 'n' }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'Say' }] }, assign('Use', [item('vOut', '-')], 'Got'), formula('Fx', 'String', 'LEFT({!Make}, 3) & {!Got.Name}'), say(ref('Fx'))]);
reading('filter_id', [getAccount('Id', 'EqualTo'), say(ref('Use.Name'))]);
reading('filter_not_id', [getAccount('Id', 'NotEqualTo'), say(ref('Use.Name'))]);
reading('filter_parent', [getAccount('ParentId', 'EqualTo'), say(ref('Use.Name'))]);
reading('filter_text', [getAccount('Site', 'EqualTo'), say(ref('Use.Name'))]);
reading('create_text_field', [{ recordCreates: [{ name: 'Use', object: 'Case', storeOutputAutomatically: true, inputAssignments: [{ field: 'Subject', value: ref('Make') }], connector: 'Get' }], recordLookups: [{ name: 'Get', object: 'Case', filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('Use') }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'Say' }] }, say(ref('Get.Subject'))]);
reading('to_subflow', [{ subflows: [{ name: 'Use', flowName: child(182, 'Kid', [v('vIn', 'String'), v('vBack', 'String'), start('A'), assign('A', [item('vBack', ref('vIn'))])]), inputAssignments: [{ name: 'vIn', value: ref('Make') }], outputAssignments: [{ name: 'vBack', assignToReference: 'vOut' }] }] }]);
reading('write_over', [assign('Use', [item('Make', 'x')], 'Say'), say(ref('Make'))]);

ask(182, 'again_fails', [v('vName', 'String'), v('vNone', 'String'), v('vOut', 'String'), v('vFirst', 'String'), v('vMsg', 'String'), start('Make'), makeAccount({ connector: 'Clear', faultConnector: 'Fault' }), assign('Clear', [item('vFirst', ref('Make')), item('vName', ref('vNone'))], 'Make'), FAULT('Use'), assign('Use', [item('vOut', ref('Make'))])], { run: go("'vName' => 'n'", 'vFirst,vOut,vMsg') });
ask(182, 'again_works', [v('vName', 'String'), v('vOut', 'String'), v('vMsg', 'String'), start('Make'), makeAccount({ connector: 'Use', faultConnector: 'Fix' }), assign('Fix', [item('vName', 'n')], 'Make'), assign('Use', [item('vOut', ref('Make'))])], { run: go('', 'vOut,vMsg') });
ask(182, 'both_stores', [v('vName', 'String'), v('vId', 'String'), v('vOut', 'String'), v('vMsg', 'String'), start('Make'), makeAccount({ assignRecordIdToReference: 'vId' }), assign('Use', [item('vOut', ref('Make'))])], { made: go("'vName' => 'n'", 'vId,vOut') });
for (const many of [false, true])
  ask(182, `input_${many ? 'list' : 'record'}`, [rec('vRow', 'Account', { isCollection: many }), v('vOut', 'String'), start('Make'), { recordCreates: [{ name: 'Make', inputReference: 'vRow', storeOutputAutomatically: true, connector: 'Use' }] }, assign('Use', [item('vOut', ref('Make'))])], { run: go(many ? "'vRow' => new List<Account>{new Account(Name = 'n')}" : "'vRow' => new Account(Name = 'n')", 'vOut') });

function makeAccountFor(fails: boolean) {
  return { recordCreates: [{ name: 'Make', object: 'Account', storeOutputAutomatically: true, inputAssignments: [{ field: fails ? 'Site' : 'Name', value: ref('$Record.Name') }], connector: 'Use', ...(fails && { faultConnector: 'Fault' }) }] };
}

for (const caught of [false, true]) {
  const fired = `hq182_${caught ? 'caught' : 'made'}`;
  ask(182, `trigger_${caught ? 'caught' : 'made'}`, [on('Account', 'RecordAfterSave', ['Site', fired], 'Make'), v('vMsg', 'String'), makeAccountFor(caught), ...(caught ? [FAULT('Use')] : []), { recordCreates: [{ name: 'Use', object: 'Contact', inputAssignments: [{ field: 'LastName', value: fired }, { field: 'AccountId', value: ref('Make') }] }] }], {
    two: `try { insert new List<Account>{new Account(Name = 'hqa', Site = '${fired}'), new Account(Name = 'hqb', Site = '${fired}')}; } catch (Exception e) { Hq_T.say(Hq_T.err(e)); } for (Contact c : [SELECT Account.Name FROM Contact WHERE LastName = '${fired}' ORDER BY Account.Name]) Hq_T.say('contact of ' + c.Account.Name);`,
  });
}

const proof = (name: string, parts: readonly object[], x = {}) => ask(182, `proof_${name}`, [v('vName', 'String'), v('vOut', 'String'), v('vMsg', 'String'), start('Gate'), gate, makeAccount({ faultConnector: 'Fault', ...x }), FAULT('Use'), ...parts], states);
const read = [assign('Use', [item('vOut', ref('Make'))])];
proof('contact', read, { object: 'Contact', inputAssignments: [{ field: 'LastName', value: ref('vName') }] });
proof('custom', [formula('Fx', 'String', 'LEFT({!make}, 1) & TEXT(LEN({!MAKE}))'), assign('Use', [item('vOut', ref('Fx'))])], { object: 'Sb_Flow__c', inputAssignments: [{ field: 'Name', value: ref('vName') }, { field: 'Mode__c', value: 'hq182' }] });
for (const operator of ['StartsWith', 'EndsWith', 'Contains']) proof(`right_${operator}`, [v('vText', 'String', { value: 'x' }), ...decide(cond('vText', operator, ref('Make')))]);
proof('left_formula', [formula('Fx', 'String', '{!Make}'), ...decide(cond('Fx', 'StartsWith', '001'))]);
proof('skipped_by_if', [formula('Fx', 'String', 'IF(TRUE, "a", {!Make})'), assign('Use', [item('vOut', ref('Fx'))])]);
proof('skipped_by_and', decide(cond('vName', 'EqualTo', 'never'), cond('Make', 'EqualTo', 'x')));
proof('second_item', [v('vTwo', 'String'), assign('Use', [item('vOut', 'one'), item('vTwo', ref('Make'))])]);
proof('fault_path', [{ recordCreates: [{ name: 'Use', object: 'Contact', inputAssignments: [{ field: 'LastName', value: 'k' }, { field: 'AccountId', value: ref('Make') }], connector: 'Done', faultConnector: 'Own' }] }, assign('Done', [item('vOut', 'created')]), assign('Own', [item('vOut', 'own fault path')])]);
proof('get_fault_path', [{ recordLookups: [{ name: 'Use', object: 'Account', filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('Make') }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'Done', faultConnector: 'Own' }] }, assign('Done', [item('vOut', ref('Use.Id'))]), assign('Own', [item('vOut', 'own fault path')])]);
proof('update_by_id', [{ recordUpdates: [{ name: 'Use', object: 'Account', filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('Make') }], inputAssignments: [{ field: 'Site', value: ref('Make') }], connector: 'Get' }], recordLookups: [{ name: 'Get', object: 'Account', filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: 'n' }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'Say' }] }, say(ref('Get.Site'))]);

for (const operator of ['StartsWith', 'EndsWith', 'Contains']) proof(`filter_${operator}`, [getAccount('Site', operator), say(ref('Use.Name'))]);
for (const [name, expression] of Object.entries({
  or: 'IF(OR(TRUE, ISBLANK({!Make})), "a", "b")',
  or_sign: 'IF(TRUE || ISBLANK({!Make}), "a", "b")',
  and: 'IF(AND(FALSE, ISBLANK({!Make})), "a", "b")',
  and_sign: 'IF(FALSE && ISBLANK({!Make}), "a", "b")',
  if_other_branch: 'IF(FALSE, {!Make}, "b")',
  if_of_a_variable: 'IF(ISBLANK({!vName}), "a", {!Make})',
  case_result: 'CASE(1, 1, "a", 2, {!Make}, "b")',
  case_default: 'CASE(1, 1, "a", {!Make})',
  blankvalue: 'BLANKVALUE("a", {!Make})',
})) proof(`formula_${name}`, [formula('Fx', 'String', expression), assign('Use', [item('vOut', ref('Fx'))])]);
