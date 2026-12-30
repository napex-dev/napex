// Parent fields of a loop item, a record variable and $Record__Prior (#189).
import { ask, assign, item, list, on, rec, ref, set, start, template } from '../ask.ts';
import { go, clean, loopOver } from '../fixtures.ts';

const parented = "Account a = new Account(Name = 'acme', Industry = 'Banking'); insert a; Contact c = new Contact(LastName = 'k', AccountId = a.Id); insert c; Contact lone = new Contact(LastName = 'lone'); insert lone;";
const contactRuns = (outs: string) => ({
  idOnly: go("'vRow' => new Contact(Id = c.Id, AccountId = a.Id), 'vRows' => new List<Contact>{new Contact(Id = c.Id, AccountId = a.Id), new Contact(Id = lone.Id)}", outs, parented),
  queriedParent: go("'vRow' => q, 'vRows' => new List<Contact>{q}", outs, `${parented} Contact q = [SELECT Id, AccountId, Account.Name, Account.Industry FROM Contact WHERE Id = :c.Id];`),
  queriedBare: go("'vRow' => q, 'vRows' => new List<Contact>{q}", outs, `${parented} Contact q = [SELECT Id, AccountId FROM Contact WHERE Id = :c.Id];`),
  unsaved: go("'vRow' => new Contact(LastName = 'n', AccountId = a.Id), 'vRows' => new List<Contact>{new Contact(LastName = 'n', AccountId = a.Id)}", outs, parented),
  emptyLookup: go("'vRow' => lone, 'vRows' => new List<Contact>{lone}", outs, parented),
  nothing: go('', outs),
});
for (const path of ['Account.Industry', 'Account.Name', 'Account.Owner.IsActive', 'Account.Parent.Name']) {
  const n = clean(path);
  const type = path.endsWith('IsActive') ? 'Boolean' : 'String';
  ask(189, `Var_${n}`, [rec('vRow', 'Contact'), rec('vRows', 'Contact', { isCollection: true }), ...set(type, ref(`vRow.${path}`))], contactRuns('vOut'));
  ask(189, `Loop_${n}`, [rec('vRow', 'Contact'), rec('vRows', 'Contact', { isCollection: true }), list('vOut', type), start('L'), ...loopOver([assign('In', [item('vOut', ref(`L.${path}`), 'Add')], 'L')])], contactRuns('vOut'));
  ask(189, `Prior_${n}`, [on('Contact', 'RecordBeforeSave', ['Title', `Hq_189_Prior_${n}`], 'A', { recordTriggerType: 'Update' }), template('T', `[{!$Record__Prior.${path}}] now [{!$Record.${path}}]`), assign('A', [item('$Record.Department', ref('T'))])], {
    moved: `${parented} Account b = new Account(Name = 'beta', Industry = 'Energy'); insert b; c.Title = F; c.AccountId = b.Id; update c; Hq_T.say([SELECT Department FROM Contact WHERE Id = :c.Id].Department);`,
    cleared: `${parented} c.Title = F; c.AccountId = null; update c; Hq_T.say([SELECT Department FROM Contact WHERE Id = :c.Id].Department);`,
    given: `${parented} lone.Title = F; lone.AccountId = a.Id; update lone; Hq_T.say([SELECT Department FROM Contact WHERE Id = :lone.Id].Department);`,
  });
}
