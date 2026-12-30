// The fault path of Update and Delete Records on other objects, row mixes and saves than the first set (#184).
import { FAULT, ask, assign, item, on, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const contacts = "insert new List<Contact>{new Contact(LastName = 'pv1', LeadSource = 'Web'), new Contact(LastName = 'pv2', LeadSource = 'Web'), new Contact(LastName = 'pv3', LeadSource = 'Web')};";
const read = "List<Contact> rs = [SELECT Id, LastName FROM Contact WHERE LastName LIKE 'pv%' ORDER BY LastName];";
const stays = "for (Contact x : [SELECT LastName, Department, Title FROM Contact WHERE LastName LIKE 'pv%' ORDER BY LastName]) Hq_T.say(x.LastName + ' ' + x.Department + ' ' + x.Title);";
const rows = (change: string) => go("'vRows' => rs", 'vOut,vMsg', `${contacts} ${read} ${change}`, stays);
const long = "'y'.repeat(200)";
const accounts = "insert new List<Account>{new Account(Name = 'pva', Site = 'pv'), new Account(Name = 'pvb', Site = 'pv')};";
const sites = "for (Account x : [SELECT Name, Site, Phone, NumberOfEmployees, Description FROM Account WHERE Name LIKE 'pv%' ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Site + ' ' + x.Phone + ' ' + x.NumberOfEmployees + ' ' + x.Description);";

const logged = (name = 'pv fault'): object => ({ recordCreates: [{ name: 'Log', object: 'Account', inputAssignments: [{ field: 'Name', value: name }, { field: 'Description', value: ref('$Flow.FaultMessage') }] }] });

for (const caught of [true, false]) {
  const x = caught ? { faultConnector: 'Fault' } : {}, n = caught ? 'caught' : 'bare';
  const vars = [v('vText', 'String'), v('vOut', 'String'), v('vMsg', 'String'), assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])];
  const update = (more: object = {}) => ({ recordUpdates: [{ name: 'Do', inputReference: 'vRows', connector: 'After', ...x, ...more }] });

  ask(184, `Mixed_update_${n}`, [rec('vRows', 'Contact', { isCollection: true }), start('Do'), update(), ...vars], {
    twoKinds: rows(`rs[0].Department = ${long}; rs[1].Department = 'kept'; rs[2].LastName = null;`),
    lastFails: rows(`rs[0].Department = 'kept'; rs[1].Title = 'kept'; rs[2].Title = ${long};`),
    oneNoId: rows("rs[0].Department = 'kept'; rs.add(new Contact(LastName = 'pv4'));"),
    repeated: rows("rs[0].Department = 'kept'; rs.add(rs[0]);"),
  });
  ask(184, `Mixed_delete_${n}`, [rec('vRows', 'Contact', { isCollection: true }), start('Do'), { recordDeletes: [{ name: 'Do', inputReference: 'vRows', connector: 'After', ...x }] }, ...vars], {
    oneNoId: rows("rs.add(new Contact(LastName = 'pv4'));"),
    oneGone: rows('delete rs[1];'),
  });
  ask(184, `Gone_update_${n}`, [rec('vRows', 'Contact', { isCollection: true }), start('Do'), update(), ...vars], {
    one: rows('delete rs[1]; rs = new List<Contact>{rs[1]};'),
    some: rows("rs[0].Department = 'kept'; delete rs[1]; delete rs[2];"),
  });
  ask(184, `Mixed_create_${n}`, [rec('vRows', 'Contact', { isCollection: true }), start('Do'), { recordCreates: [{ name: 'Do', inputReference: 'vRows', connector: 'After', ...x }] }, ...vars], {
    twoFail: go("'vRows' => new List<Contact>{new Contact(LastName = 'pv1'), new Contact(LastName = 'pv2', Department = 'y'.repeat(200)), new Contact(Department = 'pv3')}", 'vOut,vMsg', '', stays),
  });

  const holds = (where: object[], set: object[]) => ({ recordUpdates: [{ name: 'Do', object: 'Account', filterLogic: 'and', filters: where, inputAssignments: set, ...x }] });
  ask(184, `Filter_range_${n}`, [start('Do'), holds([{ field: 'Site', operator: 'EqualTo', value: 'pv' }], [{ field: 'Phone', value: ref('vText') }, { field: 'NumberOfEmployees', value: 7 }]), { ...v('vText', 'String') }, v('vMsg', 'String'), ...(caught ? [FAULT()] : [])], {
    long: go("'vText' => '1'.repeat(60)", 'vMsg', accounts, sites),
  });
  ask(184, `Filter_faults_${n}`, [v('vText', 'String'), v('vMsg', 'String'), v('vOut', 'String'), start('Do'), { recordUpdates: [{ name: 'Do', object: 'Sb_FiltType__c', filterLogic: 'and', filters: [{ field: 'Area__c', operator: 'Contains', value: ref('vText') }], inputAssignments: [{ field: 'Name', value: 'pv' }], connector: 'After', ...x }] }, assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : [])], {
    nothing: go("'vText' => null", 'vOut,vMsg'),
  });

  const two = (object: string, body: string) => `Integer d = Limits.getDmlStatements(), w = Limits.getDmlRows(); List<Database.SaveResult> ss = Database.insert(new List<${object}>{${body}}, false); Hq_T.say('dml ' + (Limits.getDmlStatements() - d) + ', rows ' + (Limits.getDmlRows() - w)); for (Database.SaveResult s : ss) Hq_T.say(s.isSuccess() + ' ' + (s.isSuccess() ? '' : s.getErrors()[0].getStatusCode() + ' ' + s.getErrors()[0].getMessage())); ${sites}`;
  const acc = `Account p = new Account(Name = 'pva', Site = 'old'), q = new Account(Name = 'pvb', Site = 'old'); insert new List<Account>{p, q};`;
  const kid = (account: string, text: string) => `new Case(Subject = F, AccountId = ${account}.Id, Description = ${text})`;
  const save = (name: string, element: object) => ask(184, `${name}_${n}`, [on('Case', 'RecordAfterSave', ['Subject', `Hq_184_${name}_${n}`], 'Do'), element, ...(caught ? [FAULT('Log'), logged(), v('vMsg', 'String')] : [])], {
    same: `${acc} ${two('Case', `${kid('p', long)}, ${kid('p', long)}`)}`,
    one: `${acc} ${two('Case', `${kid('p', "'fits'")}, ${kid('q', long)}`)}`,
  });
  save('Same_parent', { recordUpdates: [{ name: 'Do', inputReference: '$Record.Account', inputAssignments: [{ field: 'Site', value: ref('$Record.Description') }], ...x }] });
  ask(184, `Children_${n}`, [on('Account', 'RecordAfterSave', ['Site', `Hq_184_Children_${n}`], 'Do', { recordTriggerType: 'Update' }), { recordUpdates: [{ name: 'Do', inputReference: '$Record.Contacts', inputAssignments: [{ field: 'Department', value: ref('$Record.Description') }], ...x }] }, ...(caught ? [FAULT('Log'), logged(), v('vMsg', 'String')] : [])], {
    both: `Account a = new Account(Name = 'pva'); insert a; insert new List<Contact>{new Contact(LastName = 'pv1', AccountId = a.Id), new Contact(LastName = 'pv2', AccountId = a.Id)}; a.Site = F; a.Description = ${long}; try { update a; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } ${stays} ${sites}`,
  });
  ask(184, `Own_update_${n}`, [on('Account', 'RecordAfterSave', ['Site', `Hq_184_Own_update_${n}`], 'Do', { recordTriggerType: 'Update' }), { recordUpdates: [{ name: 'Do', inputReference: '$Record', inputAssignments: [{ field: 'Phone', value: ref('$Record.Description') }], ...x }] }, ...(caught ? [FAULT('Log'), logged(), v('vMsg', 'String')] : [])], {
    one: `Account a = new Account(Name = 'pva'); insert a; a.Site = F; a.Description = ${long}; try { update a; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } ${sites}`,
  });
  const found = { recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: false, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: 'pv' }], connector: 'Do' }] };
  const after = (name: string, element: object) => ask(184, `${name}_${n}`, [on('Case', 'RecordAfterSave', ['Subject', `Hq_184_${name}_${n}`], 'G'), found, element, ...(caught ? [FAULT('Log'), logged(), v('vMsg', 'String')] : [])], {
    two: `${accounts} ${two('Case', 'new Case(Subject = F), new Case(Subject = F)')}`,
    held: `${accounts} insert new Case(AccountId = [SELECT Id FROM Account WHERE Name = 'pvb'].Id); ${two('Case', 'new Case(Subject = F)')}`,
  });
  after('Saved_delete', { recordDeletes: [{ name: 'Do', inputReference: 'G', ...x }] });
  after('Saved_filter', { recordUpdates: [{ name: 'Do', object: 'Account', filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: 'pv' }], inputAssignments: [{ field: 'Description', value: ref('$Record.Subject') }], ...x }] });
}
