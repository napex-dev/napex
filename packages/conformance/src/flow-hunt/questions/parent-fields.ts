// Parent fields of a loop item, a record variable and $Record__Prior (#189).
import { ask, assign, item, list, on, rec, ref, set, start, template, v } from '../ask.ts';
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

const said = (query: string) => `for (SObject k : ${query}) Hq_T.say((String) k.get('Description'));`;
const tried = (dml: string) => `try { ${dml} } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); }`;
const bosses = "Contact x = new Contact(LastName = 'Moss', Birthdate = Date.newInstance(1970, 4, 2), HasOptedOutOfEmail = true); Contact y = new Contact(LastName = 'Reed'); insert new List<Contact>{x, y}; Contact z = new Contact(LastName = 'Vale', ReportsToId = x.Id); insert z;";
const reporting = (first: string, edit: string, then = '') => `${bosses} Contact c = new Contact(LastName = 'k'${first}); insert c; ${then} c.Title = F; ${edit} ${tried('update c;')} ${said('[SELECT Description FROM Contact WHERE Id = :c.Id]')}`;
const reports = {
  swapped: reporting(', ReportsToId = x.Id', 'c.ReportsToId = y.Id;'), other: reporting(', ReportsToId = y.Id', 'c.ReportsToId = x.Id;'), dropped: reporting(', ReportsToId = z.Id', 'c.ReportsToId = null;'),
  added: reporting('', 'c.ReportsToId = x.Id;'), never: reporting('', ''), bossChanged: reporting(', ReportsToId = y.Id', '', "y.LastName = 'Moss2'; y.HasOptedOutOfEmail = true; y.Birthdate = Date.newInstance(1999, 1, 1); update y;"),
  together: `${bosses} Contact c = new Contact(LastName = 'k', ReportsToId = y.Id); insert c; y.Title = F; y.LastName = 'Reed2'; c.Title = F; ${tried('update new List<Contact>{y, c};')} ${said('[SELECT Description FROM Contact WHERE Title = :F ORDER BY LastName]')}`,
};
const reportsTo = '$Record__Prior.ReportsTo';
const titled = (name: string, when: 'RecordBeforeSave' | 'RecordAfterSave' = 'RecordBeforeSave') => on('Contact', when, ['Title', `Hq_189_${name}`], 'D', { recordTriggerType: 'Update' });
const branch = (condition: readonly [string, string, unknown]) => ({ decisions: [{ name: 'D', defaultConnector: 'No', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [{ leftValueReference: condition[0], operator: condition[1], rightValue: condition[2] }], connector: 'Yes' }] }] });
const described = (value: string, at: string) => assign(at, [item('$Record.Description', value)]);
for (const [n, field, operator, right] of [['opted', 'HasOptedOutOfEmail', 'EqualTo', true], ['opted_null', 'HasOptedOutOfEmail', 'IsNull', true], ['not_opted', 'HasOptedOutOfEmail', 'EqualTo', false], ['born_before', 'Birthdate', 'LessThan', { dateValue: '1980-01-01' }], ['born_null', 'Birthdate', 'IsNull', true], ['boss_named', 'LastName', 'Contains', 'os'], ['two_up', 'ReportsTo.LastName', 'EqualTo', 'Moss']] as const)
  ask(189, `Boss_${n}`, [titled(`Boss_${n}`), branch([`${reportsTo}.${field}`, operator, right]), described('yes', 'Yes'), described('no', 'No')], reports);
for (const [n, path] of [['name', 'LastName'], ['born', 'Birthdate'], ['opted', 'HasOptedOutOfEmail'], ['two_up', 'ReportsTo.LastName']] as const)
  for (const when of ['RecordBeforeSave', 'RecordAfterSave'] as const) {
    const name = `Boss_text_${n}_${when.slice(6)}`;
    const write = when === 'RecordBeforeSave' ? described(ref('T') as never, 'A') : { recordUpdates: [{ name: 'A', inputReference: '$Record', inputAssignments: [{ field: 'Description', value: ref('T') }] }] };
    ask(189, name, [on('Contact', when, ['Title', `Hq_189_${name}`], 'A', { recordTriggerType: 'Update' }), template('T', `<{!${reportsTo}.${path}}>`), write], reports);
  }

const firms = "Account p = new Account(Name = 'north', Rating = 'Hot', NumberOfEmployees = 40, AnnualRevenue = 1250.5); Account q = new Account(Name = 'south'); insert new List<Account>{p, q};";
const dealt = (first: string, edit: string, then = '') => `${firms} Opportunity o = new Opportunity(Name = 'd', StageName = 'Prospecting', CloseDate = D10${first}); insert o; ${then} o.NextStep = F; ${edit} ${tried('update o;')} ${said('[SELECT Description FROM Opportunity WHERE Id = :o.Id]')}`.replace('D10', 'Date.newInstance(2026, 3, 10)');
const deals = {
  swapped: dealt(', AccountId = p.Id', 'o.AccountId = q.Id;'), other: dealt(', AccountId = q.Id', 'o.AccountId = p.Id;'), dropped: dealt(', AccountId = p.Id', 'o.AccountId = null;'), added: dealt('', 'o.AccountId = p.Id;'), never: dealt('', ''),
  firmChanged: dealt(', AccountId = q.Id', '', "q.NumberOfEmployees = 99; q.Rating = 'Hot'; update q;"),
};
for (const [n, field, operator, right] of [['staff_over', 'NumberOfEmployees', 'GreaterThan', { numberValue: 10 }], ['staff_null', 'NumberOfEmployees', 'IsNull', true], ['revenue', 'AnnualRevenue', 'EqualTo', { numberValue: 1250.5 }], ['rating', 'Rating', 'EqualTo', 'Hot'], ['rating_not', 'Rating', 'NotEqualTo', 'Hot'], ['deleted', 'IsDeleted', 'EqualTo', false], ['owner_null', 'Owner.LastName', 'IsNull', true]] as const) {
  const name = `Deal_${n}`;
  ask(189, name, [on('Opportunity', 'RecordBeforeSave', ['NextStep', `Hq_189_${name}`], 'D', { recordTriggerType: 'Update' }), branch([`$Record__Prior.Account.${field}`, operator, right]), described('yes', 'Yes'), described('no', 'No')], deals);
}
for (const path of ['NumberOfEmployees', 'AnnualRevenue', 'Rating', 'IsDeleted', 'Owner.ProfileId']) {
  const name = `Deal_text_${clean(path)}`;
  ask(189, name, [on('Opportunity', 'RecordBeforeSave', ['NextStep', `Hq_189_${name}`], 'A', { recordTriggerType: 'Update' }), template('T', `<{!$Record__Prior.Account.${path}}> now <{!$Record.Account.${path}}>`), described(ref('T') as never, 'A')], deals);
}

const lookups = [
  { n: 'std', object: 'Contact', path: '$Record.ReportsTo.HasOptedOutOfEmail', gate: 'Department', out: 'Description', far: (ticked: boolean) => `Contact x = new Contact(LastName = 'x', HasOptedOutOfEmail = ${ticked}); insert x;`, made: (link: string) => `new Contact(LastName = 'k', Department = F${link && ', ReportsToId = x.Id'})` },
  { n: 'custom', object: 'Sb_Prior__c', path: '$Record.Kin__r.Flag__c', gate: 'Name', out: 'Text__c', far: (ticked: boolean) => `Sb_Prior__c x = new Sb_Prior__c(Name = 'x', Flag__c = ${ticked}); insert x;`, made: (link: string) => `new Sb_Prior__c(Name = F${link && ', Kin__c = x.Id'})` },
] as const;
for (const { n, object, path, gate, out, far, made } of lookups)
  for (const when of ['RecordBeforeSave', 'RecordAfterSave'] as const) {
    const run = (before: string, link: string) => `${before} SObject c = ${made(link)}; ${tried('insert c;')} ${said(`[SELECT ${out} FROM ${object} WHERE Id = :c.Id]`).replace("k.get('Description')", `k.get('${out}')`)}`;
    const runs = { empty: run('', ''), ticked: run(far(true), 'x'), unticked: run(far(false), 'x') };
    const put = (value: string, at: string) => (when === 'RecordBeforeSave' ? assign(at, [item(`$Record.${out}`, value)]) : { recordUpdates: [{ name: at, inputReference: '$Record', inputAssignments: [{ field: out, value }] }] });
    const puts = (...all: (readonly [string, string])[]) => (when === 'RecordBeforeSave' ? all.map(([value, at]) => put(value, at)) : [{ recordUpdates: all.flatMap(([value, at]) => (put(value, at) as { recordUpdates: object[] }).recordUpdates) }]);
    const starts = (name: string, first: string) => on(object, when, [gate, `Hq_192_${name}`], first);
    const rule = (name: string, leftValueReference: string, operator: string, rightValue: unknown, connector: string, defaultConnector: string) => ({ name, defaultConnector, defaultConnectorLabel: 'n', rules: [{ name: `R${name}`, conditionLogic: 'and', conditions: [{ leftValueReference, operator, rightValue }], connector }] });
    for (const [m, operator, right] of [['true', 'EqualTo', true], ['false', 'EqualTo', false], ['not_false', 'NotEqualTo', false], ['null', 'IsNull', true]] as const) {
      const name = `Box_${m}_${n}_${when.slice(6)}`;
      ask(192, name, [starts(name, 'D'), { decisions: [rule('D', path, operator, right, 'Yes', 'No')] }, ...puts(['yes', 'Yes'], ['no', 'No'])], runs);
    }
    const name = `Box_assigned_${n}_${when.slice(6)}`;
    ask(192, name, [starts(name, 'A'), v('vB', 'Boolean', { value: true }), assign('A', [item('vB', ref(path))], 'D'),
      { decisions: [rule('D', 'vB', 'IsNull', true, 'None', 'E'), rule('E', 'vB', 'EqualTo', true, 'Yes', 'No')] }, ...puts(['null', 'None'], ['true', 'Yes'], ['false', 'No'])], runs);
  }
