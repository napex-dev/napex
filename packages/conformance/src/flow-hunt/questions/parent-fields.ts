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

const family = "Account a = new Account(Name = 'acme', Industry = 'Banking'); Account b = new Account(Name = 'beta'); insert new List<Account>{a, b};";
const after = (first: string, edit: string, then = '') => `${family} Contact c = new Contact(LastName = 'k'${first}); insert c; ${then} c.Title = F; ${edit} try { update c; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } Hq_T.say([SELECT Department FROM Contact WHERE Id = :c.Id].Department);`;
const decided = {
  moved: after(', AccountId = a.Id', 'c.AccountId = b.Id;'), back: after(', AccountId = b.Id', 'c.AccountId = a.Id;'), unchanged: after(', AccountId = a.Id', ''), unchangedEmpty: after('', ''),
  cleared: after(', AccountId = a.Id', 'c.AccountId = null;'), given: after('', 'c.AccountId = a.Id;'), parentChanged: after(', AccountId = a.Id', '', "a.Industry = 'Energy'; update a;"),
  several: `${family} List<Contact> cs = new List<Contact>{new Contact(LastName = 'a', AccountId = a.Id), new Contact(LastName = 'b', AccountId = b.Id), new Contact(LastName = 'c')}; insert cs; for (Contact c : cs) c.Title = F; cs[0].AccountId = b.Id; cs[1].AccountId = a.Id; try { update cs; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } for (Contact k : [SELECT Department FROM Contact WHERE Title = :F ORDER BY LastName]) Hq_T.say(k.Department);`,
};
const prior = '$Record__Prior.Account.Industry';
for (const [n, operator, right] of [['equals', 'EqualTo', 'Banking'], ['not_equals', 'NotEqualTo', 'Banking'], ['now', 'NotEqualTo', ref('$Record.Account.Industry')], ['is_null', 'IsNull', true], ['not_null', 'IsNull', false], ['starts', 'StartsWith', 'Bank']] as const)
  for (const when of ['RecordBeforeSave', 'RecordAfterSave'] as const) {
    const name = `Decision_${n}_${when.slice(6)}`;
    const answer = (value: string, at: string) => (when === 'RecordBeforeSave' ? assign(at, [item('$Record.Department', value)]) : { recordUpdates: [{ name: at, inputReference: '$Record', inputAssignments: [{ field: 'Department', value }] }] });
    const parts = [answer('yes', 'Yes'), answer('no', 'No')];
    ask(189, name, [on('Contact', when, ['Title', `Hq_189_${name}`], 'D', { recordTriggerType: 'Update' }), { decisions: [{ name: 'D', defaultConnector: 'No', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [{ leftValueReference: prior, operator, rightValue: right }], connector: 'Yes' }] }] },
      ...(when === 'RecordBeforeSave' ? parts : [{ recordUpdates: parts.flatMap((part) => (part as { recordUpdates: object[] }).recordUpdates) }])], decided);
  }
