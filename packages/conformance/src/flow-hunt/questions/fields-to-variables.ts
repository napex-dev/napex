// Get Records that hands its fields to variables (#195).
import { ask, on, ref, start, v } from '../ask.ts';
import { go, three } from '../fixtures.ts';

for (const nulls of [true, false]) for (const sorted of [false, true])
  ask(195, `Get_${nulls ? 'nulls' : 'keep'}${sorted ? '_sorted' : ''}`, [v('vSite', 'String'), v('vName', 'String', { value: 'before' }), v('vNum', 'Number', { scale: 0, value: 7 }), v('vYes', 'Boolean', { value: true }), v('vId', 'String'), start('G'),
    { recordLookups: [{ name: 'G', object: 'Account', assignNullValuesIfNoRecordsFound: nulls, filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: ref('vSite') }], outputAssignments: [{ assignToReference: 'vName', field: 'Name' }, { assignToReference: 'vNum', field: 'NumberOfEmployees' }, { assignToReference: 'vId', field: 'Industry' }, { assignToReference: 'vYes', field: 'IsDeleted' }], ...(sorted && { sortField: 'Name', sortOrder: 'Desc' }) }] },
  ], { match: go("'vSite' => 'hq'", 'vName,vNum,vYes,vId', three), none: go("'vSite' => 'nope'", 'vName,vNum,vYes,vId', three), nothing: go('', 'vName,vNum,vYes,vId') });

const texts = [v('vLast', 'String'), v('vDept', 'String', { value: 'before' }), v('vTitle', 'String'), v('vOwner', 'String')];
const into = [{ assignToReference: 'vLast', field: 'LastName' }, { assignToReference: 'vDept', field: 'Department' }, { assignToReference: 'vTitle', field: 'Title' }, { assignToReference: 'vOwner', field: 'AccountId' }];
const kit = "Account a = new Account(Name = 'acme'); insert a; insert new List<Contact>{new Contact(LastName = 'kit', Title = 'chief', AccountId = a.Id, Description = 'd'), new Contact(LastName = 'sam', Department = 'sales', Description = 'd')};";
const masked = "Hq_T.say(String.valueOf(iv.getVariableValue('vOwner') == null ? 'null' : 'an id'));";
for (const nulls of [true, false])
  ask(195, `Contact_${nulls ? 'nulls' : 'keep'}`, [...texts, v('vKey', 'String'), start('G'), { recordLookups: [{ name: 'G', object: 'Contact', assignNullValuesIfNoRecordsFound: nulls, filterLogic: 'and', filters: [{ field: 'LastName', operator: 'EqualTo', value: ref('vKey') }], outputAssignments: into }] }], Object.fromEntries(['kit', 'sam', 'nobody'].map((k) => [k, `${kit} Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vKey' => '${k}', 'vTitle' => 'given'}, 'vLast,vDept,vTitle'); ${masked}`])));
ask(195, 'In_save', [on('Account', 'RecordAfterSave', ['Site', 'Hq_195_In_save'], 'G'), v('vName', 'String'), { recordLookups: [{ name: 'G', object: 'Contact', filterLogic: 'and', filters: [{ field: 'LastName', operator: 'EqualTo', value: ref('$Record.Name') }], outputAssignments: [{ assignToReference: 'vName', field: 'Department' }], connector: 'U' }] }, { recordUpdates: [{ name: 'U', inputReference: '$Record', inputAssignments: [{ field: 'Description', value: ref('vName') }] }] }], {
  three: `${kit} Integer q = Limits.getQueries(); insert new List<Account>{new Account(Name = 'sam', Site = F), new Account(Name = 'nobody', Site = F), new Account(Name = 'kit', Site = F)}; Hq_T.say('queries ' + (Limits.getQueries() - q)); for (Account x : [SELECT Name, Description FROM Account WHERE Site = :F ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Description);`,
});
