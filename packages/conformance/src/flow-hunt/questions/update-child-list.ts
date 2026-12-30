// Update Records on a child list of the triggering record, and the parent update proved on other objects (#177).
import { ask, child, assign, formula, item, on, ref, v } from '../ask.ts';

const COUNT = "Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows(), q = Limits.getQueries(), r = Limits.getQueryRows();";
const COUNTED = "Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w) + ', queries ' + (Limits.getQueries() - q) + ', query rows ' + (Limits.getQueryRows() - r));";
const put = (name: string, inputReference: string, fields: [string, unknown][], connector?: string) => ({ recordUpdates: [{ name, inputReference, inputAssignments: fields.map(([field, value]) => ({ field, value })), ...(connector && { connector }) }] });
const updating = { recordTriggerType: 'Update' };

const parents = "Sb_Parent__c one = new Sb_Parent__c(Name = 'hq one', Score__c = 1), two = new Sb_Parent__c(Name = 'hq two', Score__c = 2), bare = new Sb_Parent__c(Name = 'hq bare'); insert new List<Sb_Parent__c>{one, two, bare};";
const kids = "insert new List<Sb_Formula__c>{new Sb_Formula__c(Name = 'hq f1', Parent__c = one.Id, Note__c = 'old'), new Sb_Formula__c(Name = 'hq f2', Parent__c = one.Id), new Sb_Formula__c(Name = 'hq f3', Parent__c = one.Id, Note__c = 'go'), new Sb_Formula__c(Name = 'hq f4', Parent__c = two.Id, Note__c = 'old'), new Sb_Formula__c(Name = 'hq f5', Note__c = 'old')};";
const shownKids = "for (Sb_Formula__c k : [SELECT Name, Note__c, Amount__c FROM Sb_Formula__c WHERE Name LIKE 'hq f%' ORDER BY Name]) Hq_T.say(k.Name + ' ' + k.Note__c + ' ' + k.Amount__c);";
const marked = (then: string, ...rows: string[]) => `${parents} ${kids} ${COUNT} ${rows.map((r) => `${r}.Tier__c = F;`).join(' ')} ${then} ${COUNTED} ${shownKids}`;
const childRuns = {
  none: marked('update bare;', 'bare'),
  several: marked('update one;', 'one'),
  two: marked('update new List<Sb_Parent__c>{one, two};', 'one', 'two'),
  oneWithout: marked('update new List<Sb_Parent__c>{bare, two};', 'bare', 'two'),
  held: `${parents} ${kids} update [SELECT Id FROM Sb_Formula__c WHERE Parent__c = :one.Id]; ${COUNT} one.Tier__c = F; update one; update one; ${COUNTED} ${shownKids}`,
};
const rules: [string, object[], [string, unknown][]][] = [
  ['Kids_Field', [], [['Note__c', ref('$Record.Name')], ['Amount__c', ref('$Record.Score__c')]]],
  ['Kids_Text', [], [['Note__c', 'go']]],
  ['Kids_Formula', [formula('Fx', 'String', '{!$Record.Name} & "!"')], [['Note__c', ref('Fx')]]],
  ['Kids_Empty', [], [['Note__c', { stringValue: '' }]]],
];
for (const [name, resources, fields] of rules) ask(177, name, [on('Sb_Parent__c', 'RecordAfterSave', ['Tier__c', `Hq_177_${name}`], 'Do', updating), ...resources, put('Do', '$Record.Formulas__r', fields)], childRuns);

const accounts = "Account one = new Account(Name = 'hq one', Description = 'first'), two = new Account(Name = 'hq two', Description = 'second'), bare = new Account(Name = 'hq bare'); insert new List<Account>{one, two, bare}; insert new List<Contact>{new Contact(LastName = 'hq c1', AccountId = one.Id, Department = 'old'), new Contact(LastName = 'hq c2', AccountId = one.Id), new Contact(LastName = 'hq c3', AccountId = two.Id), new Contact(LastName = 'hq c4')};";
const shownContacts = "for (Contact k : [SELECT LastName, Department FROM Contact WHERE LastName LIKE 'hq c%' ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Department);";
const contacts = (then: string, ...rows: string[]) => `${accounts} ${COUNT} ${rows.map((r) => `${r}.Site = F;`).join(' ')} ${then} ${COUNTED} ${shownContacts}`;
ask(177, 'Contacts', [on('Account', 'RecordAfterSave', ['Site', 'Hq_177_Contacts'], 'Do', updating), put('Do', '$Record.Contacts', [['Department', ref('$Record.Description')]])], {
  none: contacts('update bare;', 'bare'),
  several: contacts('update one;', 'one'),
  two: contacts('update new List<Account>{one, two, bare};', 'one', 'two', 'bare'),
});
ask(177, 'Contacts_created', [on('Account', 'RecordAfterSave', ['Site', 'Hq_177_Contacts_created'], 'Do', { recordTriggerType: 'Create' }), put('Do', '$Record.Contacts', [['Department', 'set']])], {
  create: `${COUNT} insert new Account(Name = 'hq new', Site = F); ${COUNTED}`,
});
ask(177, 'Contacts_then', [on('Account', 'RecordAfterSave', ['Site', 'Hq_177_Contacts_then'], 'First', updating), put('First', '$Record.Contacts', [['Department', 'first']], 'Do'), put('Do', '$Record.Contacts', [['Title', 'second']])], {
  several: `${accounts} ${COUNT} one.Site = F; update one; ${COUNTED} for (Contact k : [SELECT LastName, Department, Title FROM Contact WHERE LastName LIKE 'hq c%' ORDER BY LastName]) Hq_T.say(k.LastName + ' ' + k.Department + ' ' + k.Title);`,
});

const master = "Sb_Parent__c p = new Sb_Parent__c(Name = 'hq p', Tier__c = 'old'), o = new Sb_Parent__c(Name = 'hq o', Tier__c = 'old'); insert new List<Sb_Parent__c>{p, o};";
const shownMaster = "for (Sb_Parent__c x : [SELECT Name, Tier__c, Score__c FROM Sb_Parent__c WHERE Name LIKE 'hq %' ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Tier__c + ' ' + x.Score__c);";
const row = (kind: string, amount: number, parent = 'p.Id') => `new Sb_Child__c(Parent__c = ${parent}, Kind__c = F, Amount__c = ${amount})`;
const inserted = (...rows: string[]) => `${master} ${COUNT} insert new List<Sb_Child__c>{${rows.join(', ')}}; ${COUNTED} ${shownMaster}`;
const masterRuns = {
  one: inserted(row('a', 7)),
  backAndForth: inserted(row('a', 7), row('b', 9), row('c', 7)),
  equalApart: inserted(row('a', 7), row('b', 7), row('c', 9, 'o.Id'), row('d', 7)),
};
ask(177, 'Master_values', [on('Sb_Child__c', 'RecordAfterSave', ['Kind__c', 'Hq_177_Master_values'], 'Do'), put('Do', '$Record.Parent__r', [['Score__c', ref('$Record.Amount__c')]])], masterRuns);
ask(177, 'Master_unchanged', [on('Sb_Child__c', 'RecordAfterSave', ['Kind__c', 'Hq_177_Master_unchanged'], 'Do'), put('Do', '$Record.Parent__r', [['Tier__c', 'old']])], masterRuns);
child(177, 'Seen', [on('Sb_Parent__c', 'RecordAfterSave', ['State__c', 'Open'], 'Note', updating), { recordCreates: [{ name: 'Note', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq seen' }, { field: 'Site', value: ref('$Record.Score__c') }, { field: 'Description', value: ref('$Record__Prior.Score__c') }] }] }]);
ask(177, 'Master_seen', [on('Sb_Child__c', 'RecordAfterSave', ['Kind__c', 'Hq_177_Master_seen'], 'Do'), put('Do', '$Record.Parent__r', [['Score__c', ref('$Record.Amount__c')], ['State__c', 'Open']])], {
  backAndForth: `/* Hq_177_Seen */ ${inserted(row('a', 7), row('b', 9), row('c', 7))} for (Account a : [SELECT Site, Description FROM Account WHERE Name = 'hq seen' ORDER BY Site]) Hq_T.say('seen ' + a.Site + ' from ' + a.Description);`,
});

const withAccount = "Account a = new Account(Name = 'hq a', Site = 'old'); insert a; Integer n = 0;";
const contact = "insert new Contact(LastName = 'hq kid', Title = F, AccountId = a.Id, Department = 'new'); Contact k = [SELECT Description, AssistantName FROM Contact WHERE LastName = 'hq kid']; Hq_T.say(k.Description + ' ' + k.AssistantName + ' ' + [SELECT Site FROM Account WHERE Id = :a.Id].Site);";
ask(177, 'Read_back', [on('Contact', 'RecordAfterSave', ['Title', 'Hq_177_Read_back'], 'Before'), v('vBefore', 'String'), assign('Before', [item('vBefore', ref('$Record.Account.Site'))], 'Do'), put('Do', '$Record.Account', [['Site', ref('$Record.Department')]], 'Note'), put('Note', '$Record', [['AssistantName', ref('vBefore')], ['Description', ref('$Record.Account.Site')]])], {
  there: `${withAccount} ${contact}`,
});
ask(177, 'Read_after', [on('Contact', 'RecordAfterSave', ['Title', 'Hq_177_Read_after'], 'Do'), put('Do', '$Record.Account', [['Site', ref('$Record.Department')]], 'Note'), put('Note', '$Record', [['Description', ref('$Record.Account.Site')]])], {
  there: `${withAccount} ${contact}`,
});
ask(177, 'Case_contact', [on('Case', 'RecordAfterSave', ['Subject', 'Hq_177_Case_contact'], 'Do'), put('Do', '$Record.Contact', [['Birthdate', { dateValue: '2026-03-10' }], ['DoNotCall', { booleanValue: true }], ['Description', ref('$Record.Contact.LastName')]])], {
  there: `Contact c = new Contact(LastName = 'hq who'); insert c; ${COUNT} insert new Case(ContactId = c.Id, Subject = F); ${COUNTED} Contact x = [SELECT Birthdate, DoNotCall, Description FROM Contact WHERE Id = :c.Id]; Hq_T.say(x.Birthdate + ' ' + x.DoNotCall + ' ' + x.Description);`,
  empty: `${COUNT} insert new Case(Subject = F); ${COUNTED}`,
});
