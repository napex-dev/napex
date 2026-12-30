// Faults of Update and Delete Records and what stays (#184), Delete Records with filters (#194).
import { FAULT, ask, assign, item, on, rec, ref, start, v } from '../ask.ts';
import { go, three, left, locked } from '../fixtures.ts';

for (const caught of [true, false]) {
  const x = caught ? { faultConnector: 'Fault' } : {};
  const tail = [v('vText', 'String'), v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT('Later')] : []), ...(caught ? [{ recordCreates: [{ name: 'Later', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq9 later' }] }] }] : [])];
  const n = caught ? 'caught' : 'bare';
  ask(184, `Update_filter_${n}`, [start('Do'), { recordUpdates: [{ name: 'Do', object: 'Account', filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: 'hq' }], inputAssignments: [{ field: 'Industry', value: 'Energy' }, { field: 'Site', value: ref('vText') }], connector: 'After', ...x }] }, ...tail], {
    fine: go("'vText' => 'new'", 'vOut,vMsg', three, left), tooLong: go("'vText' => 'x'.repeat(200)", 'vOut,vMsg', three, left), noMatch: go("'vText' => 'new'", 'vOut,vMsg'),
  });
  ask(184, `Update_var_${n}`, [rec('vRows', 'Account', { isCollection: true }), start('Do'), { recordUpdates: [{ name: 'Do', inputReference: 'vRows', connector: 'After', ...x }] }, ...tail], {
    fine: go("'vRows' => rs", 'vOut,vMsg', `${three} List<Account> rs = [SELECT Id FROM Account WHERE Site = 'hq' ORDER BY Name]; for (Account r : rs) r.Description = 'd';`, left),
    oneFails: go("'vRows' => rs", 'vOut,vMsg', `${three} List<Account> rs = [SELECT Id FROM Account WHERE Site = 'hq' ORDER BY Name]; rs[0].Description = 'd'; rs[1].Site = 'x'.repeat(200);`, left),
    allFail: go("'vRows' => rs", 'vOut,vMsg', `${three} List<Account> rs = [SELECT Id FROM Account WHERE Site = 'hq' ORDER BY Name]; for (Account r : rs) r.Site = 'x'.repeat(200);`, left),
    noId: go("'vRows' => new List<Account>{new Account(Name = 'z')}", 'vOut,vMsg'),
  });
  ask(184, `Delete_var_${n}`, [rec('vRows', 'Account', { isCollection: true }), start('Do'), { recordDeletes: [{ name: 'Do', inputReference: 'vRows', connector: 'After', ...x }] }, ...tail], {
    fine: go("'vRows' => [SELECT Id FROM Account WHERE Site = 'hq']", 'vOut,vMsg', three, left),
    oneFails: go("'vRows' => [SELECT Id FROM Account WHERE Site = 'hq' ORDER BY Name]", 'vOut,vMsg', three + locked, left),
    gone: go("'vRows' => rs", 'vOut,vMsg', `${three} List<Account> rs = [SELECT Id FROM Account WHERE Site = 'hq']; delete [SELECT Id FROM Account WHERE Site = 'hq'];`, left),
  });
  ask(194, `Filter_${n}`, [start('Do'), { recordDeletes: [{ name: 'Do', object: 'Account', filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: ref('vText') }], connector: 'After', ...x }] }, ...tail], {
    two: go("'vText' => 'hq'", 'vOut,vMsg', three, left), none: go("'vText' => 'nope'", 'vOut,vMsg', three, left), nothing: go('', 'vOut,vMsg', three, left), oneFails: go("'vText' => 'hq'", 'vOut,vMsg', three + locked, left),
  });
  ask(194, `Logic_${n}`, [start('Do'), { recordDeletes: [{ name: 'Do', object: 'Account', filterLogic: '1 AND (2 OR 3)', filters: [{ field: 'Site', operator: 'EqualTo', value: 'hq' }, { field: 'Name', operator: 'EqualTo', value: 'hq1' }, { field: 'Name', operator: 'EqualTo', value: ref('vText') }], connector: 'After', ...x }] }, ...tail], { one: go("'vText' => 'zz'", 'vOut,vMsg', three, left), both: go("'vText' => 'hq2'", 'vOut,vMsg', three, left) });
}
ask(194, 'No_filters', [start('Do'), v('vOut', 'String'), { recordDeletes: [{ name: 'Do', object: 'Account', filterLogic: 'and', connector: 'After' }] }, assign('After', [item('vOut', 'after')])], { all: go('', 'vOut', three, left) });
const inserted = (more = '') => `Contact c = new Contact(LastName = 'x', Title = F${more}); try { insert c; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } Hq_T.say('left = ' + Hq_T.show([SELECT LastName, Department FROM Contact WHERE Title = :F]));`;
for (const when of ['RecordAfterSave', 'RecordBeforeSave'] as const) ask(194, `Record_${when.slice(6)}`, [on('Contact', when, ['Title', `Hq_194_Record_${when.slice(6)}`], 'Do'), { recordDeletes: [{ name: 'Do', inputReference: '$Record' }] }], { insert: inserted() });
