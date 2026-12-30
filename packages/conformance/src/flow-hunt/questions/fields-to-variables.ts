// Get Records that hands its fields to variables (#195).
import { ask, ref, start, v } from '../ask.ts';
import { go, three } from '../fixtures.ts';

for (const nulls of [true, false]) for (const sorted of [false, true])
  ask(195, `Get_${nulls ? 'nulls' : 'keep'}${sorted ? '_sorted' : ''}`, [v('vSite', 'String'), v('vName', 'String', { value: 'before' }), v('vNum', 'Number', { scale: 0, value: 7 }), v('vYes', 'Boolean', { value: true }), v('vId', 'String'), start('G'),
    { recordLookups: [{ name: 'G', object: 'Account', assignNullValuesIfNoRecordsFound: nulls, filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: ref('vSite') }], outputAssignments: [{ assignToReference: 'vName', field: 'Name' }, { assignToReference: 'vNum', field: 'NumberOfEmployees' }, { assignToReference: 'vId', field: 'Industry' }, { assignToReference: 'vYes', field: 'IsDeleted' }], ...(sorted && { sortField: 'Name', sortOrder: 'Desc' }) }] },
  ], { match: go("'vSite' => 'hq'", 'vName,vNum,vYes,vId', three), none: go("'vSite' => 'nope'", 'vName,vNum,vYes,vId', three), nothing: go('', 'vName,vNum,vYes,vId') });
