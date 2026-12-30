// Roll Back Records (#199).
import { ask, assign, item, start, v } from '../ask.ts';
import { go, left } from '../fixtures.ts';

for (const processType of ['AutoLaunchedFlow', 'Flow']) for (const more of [false, true])
  ask(199, `${processType}${more ? '_goes_on' : ''}`, [v('vOut', 'String'), start('Make'), { recordCreates: [{ name: 'Make', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq made' }], connector: 'Undo' }], recordRollbacks: [{ name: 'Undo', connector: 'A' }] }, assign('A', [item('vOut', 'after')], more ? 'Again' : undefined), ...(more ? [{ recordCreates: [{ name: 'Again', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq again' }] }] }] : []), { processType }], {
    run: go('', 'vOut', "insert new Account(Name = 'hq0');", left), empty: go('', 'vOut', '', left),
  });
