// Faults of Update and Delete Records and what stays (#184), Delete Records with filters (#194).
import { FAULT, ask, assign, item, on, rec, ref, start, v } from '../ask.ts';
import { D10, go, three, left, locked } from '../fixtures.ts';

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

const found = (all: boolean, then: string) => ({ recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: !all, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: ref('vSite') }], connector: then }] });
for (const caught of [true, false]) {
  const x = caught ? { faultConnector: 'Fault' } : {}, n = caught ? 'caught' : 'bare';
  const tail = [v('vSite', 'String'), v('vText', 'String'), v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])];
  const update = { recordUpdates: [{ name: 'Do', inputReference: 'G', connector: 'After', ...x }] };
  ask(184, `Found_${n}`, [start('G'), found(false, 'Set'), assign('Set', [item('G.Description', ref('vText')), item('G.Site', ref('vText'))], 'Do'), update, ...tail], {
    fine: go("'vSite' => 'hq', 'vText' => 'new'", 'vOut,vMsg', three, left), tooLong: go("'vSite' => 'hq', 'vText' => 'x'.repeat(200)", 'vOut,vMsg', three, left), noMatch: go("'vSite' => 'nope', 'vText' => 'new'", 'vOut,vMsg', three, left),
  });
  ask(184, `Found_gone_${n}`, [start('G'), found(false, 'Kill'), { recordDeletes: [{ name: 'Kill', object: 'Account', filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: ref('vSite') }], connector: 'Do' }] }, update, ...tail], { gone: go("'vSite' => 'hq'", 'vOut,vMsg', three, left) });
  ask(184, `Found_unchanged_${n}`, [start('G'), found(false, 'Do'), update, ...tail], { match: go("'vSite' => 'hq'", 'vOut,vMsg', three, left), noMatch: go("'vSite' => 'nope'", 'vOut,vMsg', three, left) });
  ask(184, `Found_all_${n}`, [start('G'), found(true, 'Do'), update, ...tail], { match: go("'vSite' => 'hq'", 'vOut,vMsg', three, left), noMatch: go("'vSite' => 'nope'", 'vOut,vMsg', three, left) });
}

const deletedRuns = (() => {
  const row = (extra = '') => `new Contact(LastName = 'x', Title = F${extra})`;
  const state = "for (Contact k : [SELECT LastName, IsDeleted FROM Contact WHERE LastName IN ('x', 'y', 'z') ORDER BY LastName ALL ROWS]) Hq_T.say(k.LastName + ' deleted ' + k.IsDeleted); Hq_T.say('left ' + [SELECT COUNT() FROM Contact WHERE Title = :F]);";
  const dml = "Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows();";
  const counted = "Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w));";
  const say = "for (Database.SaveResult s : rs) Hq_T.say(s.isSuccess() + ' ' + (s.getId() != null) + ' ' + s.getErrors());";
  return {
    insertOne: `Contact c = ${row()}; ${dml} insert c; ${counted} Hq_T.say('has Id ' + (c.Id != null)); ${state}`,
    insertSeveral: `${dml} List<Database.SaveResult> rs = Database.insert(new List<Contact>{${row()}, new Contact(LastName = 'y', Title = 'other'), new Contact(LastName = 'z', Title = F)}, false); ${counted} ${say} ${state}`,
    updateOne: `Contact c = new Contact(LastName = 'x'); insert c; c.Title = F; ${dml} update c; ${counted} ${state}`,
    updateSeveral: `List<Contact> cs = new List<Contact>{new Contact(LastName = 'x'), new Contact(LastName = 'y'), new Contact(LastName = 'z')}; insert cs; cs[0].Title = F; cs[1].Title = 'other'; cs[2].Title = F; ${dml} List<Database.SaveResult> rs = Database.update(cs, false); ${counted} ${say} ${state}`,
    updateAfterwards: `Contact c = ${row()}; insert c; c.Department = 'again'; update c;`,
  };
})();
for (const caught of [false, true]) {
  const n = `Own_${caught ? 'caught' : 'bare'}`;
  ask(194, n, [on('Contact', 'RecordAfterSave', ['Title', `Hq_194_${n}`], 'Do', { recordTriggerType: 'CreateAndUpdate' }), v('vMsg', 'String'), { recordDeletes: [{ name: 'Do', inputReference: '$Record', ...(caught && { faultConnector: 'Fault' }) }] }, ...(caught ? [FAULT()] : [])], deletedRuns);
  const held = `Held_${caught ? 'caught' : 'bare'}`;
  ask(194, held, [on('Account', 'RecordAfterSave', ['Site', `Hq_194_${held}`], 'Do', { recordTriggerType: 'Update' }), { recordDeletes: [{ name: 'Do', inputReference: '$Record', ...(caught && { faultConnector: 'Log' }) }] }, ...(caught ? [{ recordCreates: [{ name: 'Log', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq fault' }, { field: 'Description', value: ref('$Flow.FaultMessage') }] }] }] : [])], {
    free: `Account a = new Account(Name = 'hq1'); insert a; a.Site = F; update a; ${left} Hq_T.say('accounts ' + [SELECT COUNT() FROM Account WHERE Name = 'hq1']);`,
    held: `Account a = new Account(Name = 'hq1'); insert a; insert new Case(AccountId = a.Id); a.Site = F; try { update a; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } ${left}`,
    oneHeld: `List<Account> rs = new List<Account>{new Account(Name = 'hq1'), new Account(Name = 'hq2')}; insert rs; insert new Case(AccountId = rs[1].Id); for (Account a : rs) a.Site = F; for (Database.SaveResult s : Database.update(rs, false)) Hq_T.say(s.isSuccess() + ' ' + s.getErrors()); ${left}`,
  });
}

const flags = (object: string, where: string) => `for (${object} k : [SELECT IsDeleted, Description FROM ${object} WHERE ${where} ORDER BY CreatedDate, Id ALL ROWS]) Hq_T.say('deleted ' + k.IsDeleted + ' ' + k.Description);`;
const measured = (body: string) => `Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows(); ${body} Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w));`;
const GATE: Record<string, string> = { Lead: 'Title', Task: 'Subject', Opportunity: 'NextStep', Contact: 'Department', Account: 'Fax' };
const gone = (name: string, object: string, parts: readonly object[], runs: Record<string, string>, trigger = 'Create') => ask(194, `Prove_${name}`, [on(object, 'RecordAfterSave', [GATE[object]!, `Hq_194_Prove_${name}`], 'Do', { recordTriggerType: trigger }), ...parts], runs);
const removeOwn = (x = {}) => ({ recordDeletes: [{ name: 'Do', inputReference: '$Record', ...x }] });

gone('lead', 'Lead', [removeOwn()], {
  several: `${measured(`List<Lead> ls = new List<Lead>{new Lead(LastName = 'a', Company = 'c', Title = F), new Lead(LastName = 'b', Company = 'c', Title = F), new Lead(LastName = 'c', Company = 'c', Title = 'keep')}; insert ls;`)} for (Lead l : ls) Hq_T.say('has Id ' + (l.Id != null)); ${flags('Lead', "Company = 'c'")} Hq_T.say('left ' + [SELECT COUNT() FROM Lead WHERE Company = 'c']);`,
  again: `Lead l = new Lead(LastName = 'a', Company = 'c', Title = F); insert l; try { delete l; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); }`,
  upserted: `Lead l = new Lead(LastName = 'a', Company = 'c', Title = F); insert l; try { upsert l; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); }`,
});
gone('task', 'Task', [removeOwn()], {
  updated: `List<Task> ts = new List<Task>{new Task(Subject = 'x'), new Task(Subject = 'y')}; insert ts; ${measured(`for (Task t : ts) t.Subject = F; update ts;`)} for (Task k : [SELECT IsDeleted FROM Task WHERE Subject = :F ALL ROWS]) Hq_T.say('deleted ' + k.IsDeleted); Hq_T.say('left ' + [SELECT COUNT() FROM Task WHERE Subject = :F]);`,
}, 'Update');
const opp = (name: string, description: string) => `new Opportunity(Name = '${name}', StageName = 'Prospecting', CloseDate = ${D10}, NextStep = ${description})`;
gone('reads', 'Opportunity', [v('vMsg', 'String'), removeOwn({ connector: 'Find' }), { recordLookups: [{ name: 'Find', object: 'Opportunity', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('$Record.Id') }], connector: 'Log' }] }, { recordCreates: [{ name: 'Log', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq log' }, { field: 'Site', value: ref('$Record.Name') }, { field: 'Description', value: ref('Find.Name') }] }] }], {
  one: `Opportunity o = ${opp('hq opp', 'F')}; ${measured('insert o;')} ${left}`,
});
for (const [name, second] of [['thenUpdate', { recordUpdates: [{ name: 'Then', inputReference: '$Record', inputAssignments: [{ field: 'Description', value: 'after' }], faultConnector: 'Fault' }] }], ['twice', { recordDeletes: [{ name: 'Then', inputReference: '$Record', faultConnector: 'Fault' }] }]] as const) {
  gone(name, 'Opportunity', [v('vMsg', 'String'), removeOwn({ connector: 'Then' }), second, FAULT('Log'), { recordCreates: [{ name: 'Log', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq log' }, { field: 'Description', value: ref('vMsg') }] }] }], {
    one: `Opportunity o = ${opp('hq opp', 'F')}; try { insert o; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } ${left} ${flags('Opportunity', "Name = 'hq opp'")}`,
  });
}
const caseHeld = `List<Contact> cs = new List<Contact>{new Contact(LastName = 'hq1'), new Contact(LastName = 'hq2'), new Contact(LastName = 'hq3')}; insert cs; insert new Case(ContactId = cs[1].Id); for (Contact c : cs) c.Department = F;`;
const contacts = "for (Contact k : [SELECT LastName, IsDeleted, Title FROM Contact WHERE LastName LIKE 'hq%' ORDER BY LastName ALL ROWS]) Hq_T.say(k.LastName + ' deleted ' + k.IsDeleted + ' ' + k.Title);";
const unnumbered = (text: string) => `String.valueOf(${text}).replaceAll('[0-9]{8}', 'N')`;
gone('heldContact', 'Contact', [v('vMsg', 'String'), removeOwn({ faultConnector: 'Fault' }), FAULT('Mark'), { recordUpdates: [{ name: 'Mark', inputReference: '$Record', inputAssignments: [{ field: 'Title', value: ref('vMsg') }] }] }], {
  partial: `${caseHeld} ${measured('for (Database.SaveResult s : Database.update(cs, false)) Hq_T.say(String.valueOf(s.isSuccess()));')} for (Contact k : [SELECT LastName, IsDeleted, Title FROM Contact WHERE LastName LIKE 'hq%' ORDER BY LastName ALL ROWS]) Hq_T.say(k.LastName + ' deleted ' + k.IsDeleted + ' ' + ${unnumbered('k.Title')}?.replaceAll('003[A-Za-z0-9]{15}', 'I'));`,
}, 'Update');
gone('heldContactBare', 'Contact', [removeOwn()], {
  all: `${caseHeld} try { update cs; } catch (DmlException e) { Hq_T.say(e.getNumDml() + ' ' + e.getDmlIndex(0) + ' ' + e.getDmlType(0) + ' ' + ${unnumbered('e.getDmlMessage(0)')}); } ${contacts}`,
}, 'Update');
gone('cascade', 'Account', [removeOwn()], {
  children: `Account a = new Account(Name = 'hq1'); insert a; insert new List<Contact>{new Contact(LastName = 'hq1', AccountId = a.Id), new Contact(LastName = 'hq2', AccountId = a.Id)}; a.Fax = F; ${measured('update a;')} ${contacts} ${left}`,
}, 'Update');
