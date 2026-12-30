// The Id of the record that Create Records made (#182).
import { FAULT, ask, assign, cond, formula, item, ref, start, template, v } from '../ask.ts';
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
