// Update Records on records related to the triggering record (#177) and its fault path there (#184).
import { FAULT, ask, assign, formula, item, on, rec, ref, start, v } from '../ask.ts';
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

const DML = "Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows();";
const counted = "Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w));";
const parents = "Account a = new Account(Name = 'hq a', Site = 'old', NumberOfEmployees = 1); Account b = new Account(Name = 'hq b', Site = 'old'); insert new List<Account>{a, b}; Contact boss = new Contact(LastName = 'boss', Department = 'old'); insert boss;";
const child = (extra = '', account = 'a.Id') => `new Contact(LastName = 'kid', Title = F, AccountId = ${account}, ReportsToId = boss.Id${extra})`;
const shown = "for (Account x : [SELECT Name, Site, NumberOfEmployees FROM Account WHERE Name LIKE 'hq %' ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Site + ' ' + x.NumberOfEmployees); Hq_T.say('boss ' + [SELECT Department FROM Contact WHERE Id = :boss.Id].Department);";
const parentRuns = {
  there: `${parents} ${DML} insert ${child(", Department = 'dep'")}; ${counted} ${shown}`,
  emptySource: `${parents} ${DML} insert ${child()}; ${counted} ${shown}`,
  emptyLookup: `${DML} insert new Contact(LastName = 'kid', Title = F, Department = 'dep'); ${counted}`,
  samePerent: `${parents} ${DML} insert new List<Contact>{${child(", Department = 'd1'")}, ${child(", Department = 'd2'")}}; ${counted} ${shown}`,
  twoParents: `${parents} ${DML} insert new List<Contact>{${child(", Department = 'd1'")}, ${child(", Department = 'd2'", 'b.Id')}, new Contact(LastName = 'kid', Title = F, Department = 'd3')}; ${counted} ${shown}`,
};
type Source = [string, object[], unknown];
const sources = (parent: string): Source[] => [
  ['Text', [], 'set'],
  ['Formula', [formula('Fx', 'String', '"f " & {!$Record.LastName}')], ref('Fx')],
  ['ParentField', [], ref(`${parent}.${parent.endsWith('Account') ? 'Name' : 'LastName'}`)],
  ['Department', [], ref('$Record.Department')],
  ['Empty', [], { stringValue: '' }],
  ['NoValue', [], undefined],
];
for (const [n, input, field] of [['Account', '$Record.Account', 'Site'], ['ReportsTo', '$Record.ReportsTo', 'Department']] as const)
  for (const [from, resources, value] of sources(input)) {
    const name = `${n}_${from}`;
    ask(177, name, [on('Contact', 'RecordAfterSave', ['Title', `Hq_177_${name}`], 'Do'), ...resources, { recordUpdates: [{ name: 'Do', inputReference: input, inputAssignments: [{ field, ...(value !== undefined && { value }) }] }] }], parentRuns);
  }
ask(177, 'Account_Number', [on('Contact', 'RecordAfterSave', ['Title', 'Hq_177_Account_Number'], 'Do'), formula('Fx', 'Number', 'LEN({!$Record.Department}) * 10'), { recordUpdates: [{ name: 'Do', inputReference: '$Record.Account', inputAssignments: [{ field: 'NumberOfEmployees', value: ref('Fx') }, { field: 'Site', value: ref('$Record.LastName') }] }] }], parentRuns);
for (const [n, input, field] of [['Account', '$Record.Account', 'Site'], ['ReportsTo', '$Record.ReportsTo', 'Department']] as const) {
  ask(177, `${n}_bare`, [on('Contact', 'RecordAfterSave', ['Title', `Hq_177_${n}_bare`], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: input }] }], parentRuns);
  ask(177, `${n}_assigned`, [on('Contact', 'RecordAfterSave', ['Title', `Hq_177_${n}_assigned`], 'Set'), assign('Set', [item(`${input}.${field}`, ref('$Record.Department'))], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: input }] }], parentRuns);
}
ask(177, 'Updated_contact', [on('Contact', 'RecordAfterSave', ['Title', 'Hq_177_Updated_contact'], 'Do', { recordTriggerType: 'Update' }), { recordUpdates: [{ name: 'Do', inputReference: '$Record.Account', inputAssignments: [{ field: 'Site', value: ref('$Record.Department') }] }] }], {
  moved: `${parents} Contact c = new Contact(LastName = 'kid', AccountId = a.Id); insert c; ${DML} c.Title = F; c.Department = 'moved'; c.AccountId = b.Id; update c; ${counted} ${shown}`,
  cleared: `${parents} Contact c = new Contact(LastName = 'kid', AccountId = a.Id); insert c; ${DML} c.Title = F; c.Department = 'x'; c.AccountId = null; update c; ${counted} ${shown}`,
});

const logged = { recordCreates: [{ name: 'Log', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq fault' }, { field: 'Description', value: ref('$Flow.FaultMessage') }] }] };
const first = { recordCreates: [{ name: 'First', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq first' }], connector: 'Do' }] };
const results = "for (Database.SaveResult s : rs) Hq_T.say(s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getStatusCode() + ' ' + s.getErrors()[0].getMessage() + ' ' + s.getErrors()[0].getFields()));";
const stays = "for (Account x : [SELECT Name, Site, Description FROM Account WHERE Name LIKE 'hq %' ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Site + ' ' + x.Description); Hq_T.say('contacts ' + [SELECT COUNT() FROM Contact WHERE Title = :F]);";
const long = ", Description = 'x'.repeat(200)", fits = ", Description = 'fits'";
const rows = (...all: string[]) => `${parents} ${DML} List<Database.SaveResult> rs = Database.insert(new List<Contact>{${all.join(', ')}}, false); ${counted} ${results} ${stays}`;
const failing = {
  fine: rows(child(fits)),
  tooLong: rows(child(long)),
  thrown: `${parents} insert ${child(long)};`,
  oneOfTwoSame: rows(child(fits), child(long)),
  longFirstSame: rows(child(long), child(fits)),
  oneOfTwoParents: rows(child(fits), child(long, 'b.Id')),
  allOrNone: `${parents} try { insert new List<Contact>{${child(fits)}, ${child(long, 'b.Id')}}; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } ${stays}`,
  emptyLookup: `${DML} insert new Contact(LastName = 'kid', Title = F${long}); ${counted} ${stays}`,
};
for (const caught of [false, true]) for (const assigned of [false, true]) {
  const name = `Parent_${assigned ? 'assigned' : 'values'}_${caught ? 'caught' : 'bare'}`;
  const update = { recordUpdates: [{ name: 'Do', inputReference: '$Record.Account', ...(!assigned && { inputAssignments: [{ field: 'Site', value: ref('$Record.Description') }] }), ...(caught && { faultConnector: 'Log' }) }] };
  ask(184, name, [on('Contact', 'RecordAfterSave', ['Title', `Hq_184_${name}`], assigned ? 'Set' : 'First'), ...(assigned ? [assign('Set', [item('$Record.Account.Site', ref('$Record.Description'))], 'First')] : []), first, update, ...(caught ? [logged] : [])], failing);
}

for (const version of ['62.0', '50.0'])
  for (const assigned of [false, true]) {
    const name = `Master_${assigned ? 'assigned' : 'bare'}_${version.slice(0, 2)}`;
    ask(177, name, [on('Sb_Child__c', 'RecordAfterSave', ['Kind__c', `Hq_177_${name}`], assigned ? 'Set' : 'Do'), ...(assigned ? [assign('Set', [item('$Record.Parent__r.Tier__c', 'new')], 'Do')] : []), { recordUpdates: [{ name: 'Do', inputReference: '$Record.Parent__r' }] }, { apiVersion: version }], {
      there: `Sb_Parent__c p = new Sb_Parent__c(Name = 'p', Tier__c = 'old'); insert p; ${DML} insert new Sb_Child__c(Parent__c = p.Id, Kind__c = F); ${counted} Hq_T.say([SELECT Tier__c FROM Sb_Parent__c WHERE Id = :p.Id].Tier__c);`,
    });
  }
for (const [n, input, field] of [['Account', '$Record.Account', 'Site'], ['ReportsTo', '$Record.ReportsTo', 'Department']] as const)
  ask(177, `${n}_assigned_50`, [on('Contact', 'RecordAfterSave', ['Title', `Hq_177_${n}_assigned_50`], 'Set'), assign('Set', [item(`${input}.${field}`, ref('$Record.Department'))], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: input }] }, { apiVersion: '50.0' }], parentRuns);
