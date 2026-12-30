// Update Records on records related to the triggering record (#177).
import { FAULT, ask, assign, item, on, rec, ref, start, v } from '../ask.ts';
import { go, left } from '../fixtures.ts';

for (const caught of [false, true]) for (const [n, input] of [['Account', '$Record.Account'], ['ReportsTo', '$Record.ReportsTo']]) {
  const name = `${n}${caught ? '_caught' : ''}`;
  ask(177, name, [on('Contact', 'RecordAfterSave', ['Title', `Hq_177_${name}`], 'Do'), v('vMsg', 'String'), { recordUpdates: [{ name: 'Do', inputReference: input, inputAssignments: [{ field: n === 'Account' ? 'Site' : 'Department', value: ref('$Record.Department') }], ...(caught && { faultConnector: 'Fault' }) }] }, ...(caught ? [FAULT()] : [])], {
    there: `Account a = new Account(Name = 'acme'); insert a; Contact boss = new Contact(LastName = 'boss'); insert boss; insert new Contact(LastName = 'x', Title = F, Department = 'd', AccountId = a.Id, ReportsToId = boss.Id); Hq_T.say([SELECT Site FROM Account WHERE Id = :a.Id].Site + ' ' + [SELECT Department FROM Contact WHERE Id = :boss.Id].Department);`,
    emptyLookup: `Integer d = Limits.getDmlStatements(); insert new Contact(LastName = 'x', Title = F, Department = 'd'); Hq_T.say('saved, dml ' + (Limits.getDmlStatements() - d));`,
    samePerent: `Account a = new Account(Name = 'acme'); insert a; Contact boss = new Contact(LastName = 'boss'); insert boss; Integer r = Limits.getDmlRows(); insert new List<Contact>{new Contact(LastName = 'x', Title = F, Department = 'd1', AccountId = a.Id, ReportsToId = boss.Id), new Contact(LastName = 'y', Title = F, Department = 'd2', AccountId = a.Id, ReportsToId = boss.Id)}; Hq_T.say([SELECT Site FROM Account WHERE Id = :a.Id].Site + ' ' + [SELECT Department FROM Contact WHERE Id = :boss.Id].Department + ' rows ' + (Limits.getDmlRows() - r));`,
  });
}
ask(177, 'Variable', [rec('vRow', 'Account'), v('vOut', 'String'), start('Do'), { recordUpdates: [{ name: 'Do', inputReference: 'vRow', inputAssignments: [{ field: 'Site', value: 'set' }], connector: 'After' }] }, assign('After', [item('vOut', 'after')])], {
  saved: go("'vRow' => a", 'vOut,vRow', "Account a = new Account(Name = 'hq1', Site = 's'); insert a; a.Description = 'mine';", `${left} Hq_T.say('caller ' + a.Site);`), nothing: go('', 'vOut,vRow'), unsaved: go("'vRow' => new Account(Name = 'z')", 'vOut,vRow'),
});
