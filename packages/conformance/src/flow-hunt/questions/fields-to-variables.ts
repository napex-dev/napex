// Get Records that hands its fields to variables (#195).
import { ask, assign, item, on, ref, start, v } from '../ask.ts';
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

const hand = (...pairs: [string, string][]) => pairs.map(([assignToReference, field]) => ({ assignToReference, field }));
const by = (object: string, field: string, value: unknown, outputAssignments: object[], more = {}) => ({ recordLookups: [{ name: 'G', object, assignNullValuesIfNoRecordsFound: false, filterLogic: 'and', filters: [{ field, operator: 'EqualTo', value }], outputAssignments, ...more }] });
const lead = "Lead l = new Lead(LastName = 'vik', Company = 'oak', Email = 'vik@example.com', Phone = '12 34', Website = 'example.com/a', Description = 'two words', LeadSource = 'Web'); insert l;";
const own = "Hq_T.say(String.valueOf(iv.getVariableValue('vSelf') == l.Id) + ' ' + String.valueOf(iv.getVariableValue('vSelf')).length() + ' ' + String.valueOf(iv.getVariableValue('vOwner') == UserInfo.getUserId()));";
ask(195, 'Prove_texts', [...['vMail', 'vPhone', 'vWeb', 'vNote', 'vSource', 'vSelf', 'vOwner', 'vKey'].map((n) => v(n, 'String')), start('G'),
  by('Lead', 'Company', ref('vKey'), hand(['vMail', 'Email'], ['vPhone', 'Phone'], ['vWeb', 'Website'], ['vNote', 'Description'], ['vSource', 'LeadSource'], ['vSelf', 'Id'], ['vOwner', 'OwnerId']))],
  { oak: `${lead} Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vKey' => 'oak'}, 'vMail,vPhone,vWeb,vNote,vSource'); ${own}` });
const sums = "insert new List<Account>{new Account(Name = 'sum', AnnualRevenue = 1234.5, NumberOfEmployees = 40), new Account(Name = 'round', AnnualRevenue = 700, NumberOfEmployees = 0), new Account(Name = 'bare')};";
ask(195, 'Prove_numbers', [v('vKey', 'String'), v('vMoney', 'Number', { scale: 2 }), v('vWhole', 'Number', { scale: 0 }), v('vCount', 'Number', { scale: 0 }), v('vCur', 'Currency', { scale: 2 }), v('tMoney', 'String'), v('tWhole', 'String'), v('tCount', 'String'), v('tCur', 'String'), start('G'),
  by('Account', 'Name', ref('vKey'), hand(['vMoney', 'AnnualRevenue'], ['vWhole', 'AnnualRevenue'], ['vCount', 'NumberOfEmployees'], ['vCur', 'AnnualRevenue']), { connector: 'T' }),
  assign('T', [item('tMoney', ref('vMoney')), item('tWhole', ref('vWhole')), item('tCount', ref('vCount')), item('tCur', ref('vCur'))])],
  Object.fromEntries(['sum', 'round', 'bare'].map((k) => [k, `${sums} ${go(`'vKey' => '${k}'`, 'vMoney,vWhole,vCount,vCur,tMoney,tWhole,tCount,tCur')}`])));
const deals = "insert new List<Opportunity>{new Opportunity(Name = 'won', StageName = 'Closed Won', CloseDate = Date.newInstance(2026, 3, 10), Amount = 99.25), new Opportunity(Name = 'open', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 3, 10))};";
ask(195, 'Prove_flags', [v('vKey', 'String'), v('vWon', 'Boolean'), v('vClosed', 'Boolean', { value: true }), v('vAmount', 'Currency', { scale: 2, value: 5 }), v('vStage', 'String'), start('G'),
  by('Opportunity', 'Name', ref('vKey'), hand(['vWon', 'IsWon'], ['vClosed', 'IsClosed'], ['vAmount', 'Amount'], ['vStage', 'StageName']), { getFirstRecordOnly: true })],
  Object.fromEntries(['won', 'open', 'gone'].map((k) => [k, `${deals} ${go(`'vKey' => '${k}'`, 'vWon,vClosed,vAmount,vStage')}`])));
for (const sorted of [true, false])
  ask(195, `Prove_first${sorted ? '_sorted' : ''}`, [v('vName', 'String'), v('vRating', 'String'), start('G'),
    by('Account', 'Site', 'hq', hand(['vName', 'Name'], ['vRating', 'Rating']), { getFirstRecordOnly: true, ...(sorted && { sortField: 'Name', sortOrder: 'Asc' }) })],
  { two: go('', 'vName,vRating', three) });
ask(195, 'Prove_plain', [v('vName', 'String'), start('G'), { recordLookups: [{ name: 'G', object: 'Account', getFirstRecordOnly: true, filterLogic: 'and', filters: [{ field: 'Site', operator: 'EqualTo', value: 'hq' }], storeOutputAutomatically: true, connector: 'A' }] }, assign('A', [item('vName', ref('G.Name'))])],
  { two: go('', 'vName', three) });
const people = "insert new List<Contact>{new Contact(LastName = 'kit', Title = 'chief'), new Contact(LastName = 'sam', Department = 'sales')};";
for (const nulls of [true, false])
  ask(195, `Prove_save_${nulls ? 'nulls' : 'keep'}`, [on('Account', 'RecordBeforeSave', ['Site', `Hq_195_Prove_save_${nulls ? 'nulls' : 'keep'}`], 'G'), v('vDept', 'String', { value: 'before' }),
    by('Contact', 'LastName', ref('$Record.Name'), hand(['vDept', 'Department']), { assignNullValuesIfNoRecordsFound: nulls, connector: 'A' }), assign('A', [item('$Record.Description', ref('vDept'))])],
  { three: `${people} Integer q = Limits.getQueries(), r = Limits.getQueryRows(); insert new List<Account>{new Account(Name = 'sam', Site = F), new Account(Name = 'nobody', Site = F), new Account(Name = 'kit', Site = F)}; Hq_T.say('queries ' + (Limits.getQueries() - q) + ', rows ' + (Limits.getQueryRows() - r)); for (Account x : [SELECT Name, Description FROM Account WHERE Site = :F ORDER BY Name]) Hq_T.say(x.Name + ' ' + x.Description);` });
