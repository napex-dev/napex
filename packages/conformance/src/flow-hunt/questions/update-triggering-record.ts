// Update Records on the triggering record or its parent with conditions (#176).
import { ask, assign, item, on, ref } from '../ask.ts';

const savedNote = (more: string) => `Contact c = new Contact(LastName = 'x', Title = F${more}); try { insert c; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } Hq_T.say(Hq_T.show([SELECT LastName, Department, Description FROM Contact WHERE Title = :F]));`;
for (const when of ['RecordBeforeSave', 'RecordAfterSave'] as const) for (const [n, logic, filters] of [
  ['one', 'and', [['Department', 'EqualTo', 'yes']]], ['or', 'or', [['Department', 'EqualTo', 'yes'], ['Department', 'EqualTo', 'maybe']]], ['custom', '1 AND NOT 2', [['Department', 'IsNull', false], ['Department', 'EqualTo', 'no']]],
] as const) {
  const name = `${when.slice(6)}_${n}`;
  ask(176, name, [on('Contact', when, ['Title', `Hq_176_${name}`], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: '$Record', filterLogic: logic, filters: filters.map(([field, operator, value]) => ({ field, operator, value })), inputAssignments: [{ field: 'Description', value: 'updated' }] }] }],
    { yes: savedNote(", Department = 'yes'"), no: savedNote(", Department = 'no'"), maybe: savedNote(", Department = 'maybe'"), nothing: savedNote('') });
}

const DML = "Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows();";
const counted = "Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w));";
const conditions: [string, string, [string, string, unknown][]][] = [
  ['isNull', 'and', [['Department', 'IsNull', true]]], ['notNull', 'and', [['Department', 'IsNull', false]]], ['notEqual', 'and', [['Department', 'NotEqualTo', 'yes']]],
  ['notEmpty', 'and', [['Department', 'NotEqualTo', '']]], ['both', 'and', [['Department', 'IsNull', false], ['Department', 'NotEqualTo', 'no']]], ['prior', 'and', [['Description', 'IsNull', true], ['Department', 'NotEqualTo', 'no']]],
];
const rowsOf = (...all: string[]) => `${DML} insert new List<Contact>{${all.map((x, i) => `new Contact(LastName = 'k${i}', Title = F${x})`).join(', ')}}; ${counted} for (Contact k : [SELECT LastName, Department, Description, MailingCity FROM Contact WHERE Title = :F ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Department + ' ' + k.Description + ' ' + k.MailingCity);`;
for (const [n, logic, filters] of conditions)
  ask(176, `Own_${n}`, [on('Contact', 'RecordAfterSave', ['Title', `Hq_176_Own_${n}`], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: '$Record', filterLogic: logic, filters: filters.map(([field, operator, value]) => ({ field, operator, value })), inputAssignments: [{ field: 'MailingCity', value: 'updated' }] }] }], {
    yes: rowsOf(", Department = 'yes'"), no: rowsOf(", Department = 'no'"), nothing: rowsOf(''), mixed: rowsOf(", Department = 'yes'", ", Department = 'no'", ''), otherCase: rowsOf(", Department = 'YES'"), none: rowsOf(", Department = 'yes', Description = 'd'", ", Department = 'yes', Description = 'd'"),
  });

const ticked = "Contact boss = new Contact(LastName = 'boss', DoNotCall = true, Department = 'old'); Contact other = new Contact(LastName = 'other', Department = 'old'); insert new List<Contact>{boss, other};";
const bosses = "for (Contact k : [SELECT LastName, Department, DoNotCall FROM Contact WHERE Id IN (:boss.Id, :other.Id) ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Department + ' ' + k.DoNotCall);";
const gone = (...under: string[]) => `${ticked} List<Contact> cs = new List<Contact>{${under.map((x, i) => `new Contact(LastName = 'k${i}', Title = F${x})`).join(', ')}}; insert cs; ${DML} try { delete cs; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } ${counted} ${bosses} Hq_T.say('left ' + [SELECT COUNT() FROM Contact WHERE Title = :F]);`;
const deleting = { triggerType: 'RecordBeforeDelete', recordTriggerType: 'Delete' };
for (const [n, value, operator] of [['ticked', true, 'EqualTo'], ['unticked', false, 'EqualTo']] as const)
  for (const values of [true, false]) {
    const name = `Deleted_${n}${values ? '' : '_bare'}`;
    ask(176, name, [on('Contact', 'RecordBeforeSave', ['Title', `Hq_176_${name}`], values ? 'Do' : 'Set', deleting), ...(values ? [] : [assign('Set', [item('$Record.ReportsTo.Department', 'gone')], 'Do')]), { recordUpdates: [{ name: 'Do', inputReference: '$Record.ReportsTo', filterLogic: 'and', filters: [{ field: 'DoNotCall', operator, value }], ...(values && { inputAssignments: [{ field: 'Department', value: 'gone' }] }) }] }], {
      holds: gone(', ReportsToId = boss.Id'), fails: gone(', ReportsToId = other.Id'), empty: gone(''), mixed: gone(', ReportsToId = boss.Id', ', ReportsToId = other.Id', ''), sameParent: gone(', ReportsToId = boss.Id', ', ReportsToId = boss.Id'),
    });
  }
ask(176, 'Master', [on('Sb_Child__c', 'RecordBeforeSave', ['Kind__c', 'Hq_176_Master'], 'Do', deleting), { recordUpdates: [{ name: 'Do', inputReference: '$Record.Parent__r', filterLogic: 'and', filters: [{ field: 'Active__c', operator: 'EqualTo', value: true }], inputAssignments: [{ field: 'Tier__c', value: 'gone' }] }] }],
  Object.fromEntries([['holds', 'true'], ['fails', 'false']].map(([n, active]) => [n, `Sb_Parent__c p = new Sb_Parent__c(Name = 'p', Active__c = ${active}); insert p; Sb_Child__c k = new Sb_Child__c(Parent__c = p.Id, Kind__c = F); insert k; ${DML} delete k; ${counted} Hq_T.say([SELECT Tier__c FROM Sb_Parent__c WHERE Id = :p.Id].Tier__c);`])));

const spent = "Integer q = Limits.getQueries(), s = Limits.getDmlStatements();";
const used = "Hq_T.say('queries ' + (Limits.getQueries() - q) + ', dml ' + (Limits.getDmlStatements() - s));";
const people = "for (Contact k : [SELECT LastName, Department, Description, MailingCity FROM Contact WHERE Title = :F ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Department + ' ' + k.Description + ' ' + k.MailingCity);";
const person = (name: string, more = '') => `new Contact(LastName = '${name}', Title = F${more})`;
const inserted = (setup: string, ...rows: string[]) => `${setup} ${spent} insert new List<Contact>{${rows.join(', ')}}; ${used} ${people}`;
const own = (name: string, field: string, operator: string, value: unknown, set: [string, unknown], connector?: string) => ({ name, inputReference: '$Record', filterLogic: 'and', filters: [{ field, operator, value }], inputAssignments: [{ field: set[0], value: set[1] }], ...(connector && { connector }) });
const saved = (name: string, parts: object[], runs: Record<string, string>, more = {}) => ask(176, name, [on('Contact', 'RecordAfterSave', ['Title', `Hq_176_${name}`], 'Do', more), ...parts], runs);
const account = (site: string) => `Account a = new Account(Name = 'hq acme'${site && `, Site = '${site}'`}); insert a;`;

saved('Prove_Looked', [{ recordLookups: [{ name: 'Do', object: 'Account', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('$Record.AccountId') }], connector: 'Put' }] }, { recordUpdates: [own('Put', 'Department', 'NotEqualTo', ref('Do.Site'), ['Department', ref('Do.Site')])] }], {
  differs: inserted(account('North'), person('x', ", AccountId = a.Id, Department = 'old'")),
  otherCase: inserted(account('North'), person('x', ", AccountId = a.Id, Department = 'NORTH'")),
  bare: inserted(account('North'), person('x', ', AccountId = a.Id')),
  emptySource: inserted(account(''), person('x', ", AccountId = a.Id, Department = 'old'")),
  notFound: inserted('', person('x', ", Department = 'old'")),
  bothEmpty: inserted('', person('x')),
  updated: `${account('North')} Contact c = ${person('x', ", AccountId = a.Id, Department = 'North'")}; insert c; ${spent} c.Department = 'moved'; update c; ${used} ${people}`,
}, { recordTriggerType: 'CreateAndUpdate' });
saved('Prove_Parent_value', [{ recordUpdates: [own('Do', 'Department', 'IsNull', true, ['Department', ref('$Record.Account.Site')], 'Next'), own('Next', 'MailingCity', 'IsNull', true, ['MailingCity', ref('$Record.Account.Name')])] }], {
  bare: inserted(account('North'), person('x', ', AccountId = a.Id')),
  preset: inserted(account('North'), person('x', ", AccountId = a.Id, Department = 'mine', MailingCity = 'here'")),
  noAccount: inserted('', person('x')),
  three: inserted(account('North'), person('k0', ', AccountId = a.Id'), person('k1', ", AccountId = a.Id, Department = 'mine'"), person('k2', ", AccountId = a.Id, Department = 'mine', MailingCity = 'here'")),
});
saved('Prove_Stale', [{ recordUpdates: [{ name: 'Do', inputReference: '$Record', inputAssignments: [{ field: 'Department', value: 'first' }], connector: 'Next' }, own('Next', 'Department', 'IsNull', true, ['MailingCity', 'still empty'])] }], {
  bare: inserted('', person('x')), preset: inserted('', person('x', ", Department = 'mine'")),
});
saved('Prove_Twice', [{ recordUpdates: [own('Do', 'Department', 'IsNull', true, ['Department', 'a'], 'Next'), own('Next', 'Department', 'IsNull', true, ['Department', 'b'])] }], {
  bare: inserted('', person('x')), two: inserted('', person('k0'), person('k1')),
});

const contacts = "Contact quiet = new Contact(LastName = 'quiet', HasOptedOutOfEmail = true, Department = 'old'), loud = new Contact(LastName = 'loud', Department = 'old'); insert new List<Contact>{quiet, loud};";
const deleted = (...under: string[]) => `${contacts} List<Case> cs = new List<Case>{${under.map((x) => `new Case(Subject = F${x})`).join(', ')}}; insert cs; ${spent} delete cs; ${used} for (Contact k : [SELECT LastName, Department FROM Contact WHERE Id IN (:quiet.Id, :loud.Id) ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Department);`;
for (const [n, value] of [['Quiet', true], ['Loud', false]] as const)
  ask(176, `Prove_${n}`, [on('Case', 'RecordBeforeSave', ['Subject', `Hq_176_Prove_${n}`], 'Do', deleting), { recordUpdates: [{ name: 'Do', inputReference: '$Record.Contact', filterLogic: 'and', filters: [{ field: 'HasOptedOutOfEmail', operator: 'EqualTo', value }], inputAssignments: [{ field: 'Department', value: ref('$Record.Subject') }] }] }], {
    holds: deleted(', ContactId = quiet.Id'), fails: deleted(', ContactId = loud.Id'), none: deleted(''), mixed: deleted(', ContactId = quiet.Id', ', ContactId = loud.Id', ''),
  });
