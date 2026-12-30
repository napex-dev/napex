// Held-out questions for the text and whole numbers a flow writes (#183).
import { ask, assign, formula, item, list, on, rec, ref, start, v } from '../ask.ts';
import { go, loopOver } from '../fixtures.ts';

const scaled = (type: string, scale: number) => (type === 'Number' || type === 'Currency' ? { scale } : {});
const each = (values: readonly string[], run: (value: string) => string) => Object.fromEntries(values.map((value, i) => [`r${i}`, run(value)]));

const into = (name: string, type: string, scale: number, object: string, field: string, values: readonly string[], operator = 'Assign', given = '') =>
  ask(183, name, [v('vIn', type, scaled(type, scale)), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'), operator)])],
    each(values, (value) => go(`'vIn' => ${value}, 'vRow' => new ${object}(${given})`, 'vRow')));

const fine = ['0.0005', '-0.0005', '2.0625', '-7.77775', '45678.123456789', '-0.0000001', '1.005', '-1.005', '8.999999', '9876543210.5'];
for (const type of ['Number', 'Currency']) for (const scale of [0, 3, 4, 6]) into(`P_${type.slice(0, 3)}_${scale}`, type, scale, 'Case', 'Description', fine);

const signs = ['-0.0004', '-0.04', '-0.4', '-6.5', '-1000000.005'];
for (const type of ['Number', 'Currency']) into(`P_Neg${type.slice(0, 3)}`, type, 2, 'Lead', 'Title', signs);

into('P_Bool', 'Boolean', 0, 'Contact', 'Title', ['false', 'true']);
into('P_Pick', 'Picklist', 0, 'Contact', 'Title', ["'A & B <c>'", "' spaced '"]);
into('P_Multi', 'Multipicklist', 0, 'Case', 'Subject', ["'z;a;m'", "'x; y'"]);
const dates = ['Date.newInstance(2031, 1, 9)', 'Date.newInstance(2028, 2, 29)', 'Date.newInstance(1900, 1, 1)', 'Date.newInstance(1850, 8, 3)', 'Date.newInstance(2026, 3, 1)'];
into('P_Day', 'Date', 0, 'Case', 'Description', dates);
const moments = ['Datetime.newInstanceGmt(2031, 5, 17, 0, 0, 0)', 'Datetime.newInstanceGmt(2031, 5, 17, 12, 0, 0)', 'Datetime.newInstanceGmt(2027, 3, 14, 9, 59, 59)', 'Datetime.newInstanceGmt(2027, 3, 14, 10, 0, 0)', 'Datetime.newInstanceGmt(2028, 2, 29, 23, 59, 59)', 'Datetime.newInstanceGmt(2027, 1, 1, 3, 4, 5)'];
into('P_Moment', 'DateTime', 0, 'Case', 'Description', moments);

for (const [type, value] of [['Number', '-3.456'], ['Currency', '7654321'], ['Date', 'Date.newInstance(2027, 11, 3)'], ['DateTime', 'Datetime.newInstanceGmt(2027, 11, 3, 18, 45, 0)'], ['Boolean', 'false'], ['Picklist', "'Other'"]] as const)
  into(`P_Add_${type}`, type, 1, 'Account', 'Site', [value, 'null'], 'Add', "Site = 'was '");

const sourced = ['2.6665', '2.6675', '-0.0005', '-0.0015', '7000000', '-98765.4321', '0.9995', '31.1'];
for (const [n, object, field] of [['Rev', 'Account', 'AnnualRevenue'], ['Amt', 'Opportunity', 'Amount'], ['Score', 'Sb_Flow__c', 'Score__c'], ['Emp', 'Lead', 'NumberOfEmployees'], ['Prob', 'Opportunity', 'Probability']] as const)
  ask(183, `P_Field_${n}`, [rec('vFrom', object), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref(`vFrom.${field}`))])],
    each(n === 'Emp' ? ['0', '-1234567', '2147483647'] : n === 'Prob' ? ['33.5', '0', '99.999'] : sourced, (value) => go(`'vFrom' => new ${object}(${field} = ${value}), 'vRow' => new Case()`, 'vRow')));

ask(183, 'P_Parent', [rec('vFrom', 'Contact'), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('vFrom.Account.AnnualRevenue')), item('vRow.Subject', ref('vFrom.Account.CreatedDate'))])],
  each(['2500000.0625', '-4.5'], (value) => go(`'vFrom' => new Contact(Account = new Account(AnnualRevenue = ${value})), 'vRow' => new Case()`, 'vRow')));
ask(183, 'P_Loop', [list('vRows', 'SObject', { objectType: 'Opportunity' }), v('vOut', 'String'), start('L'), ...loopOver([assign('In', [item('vOut', ref('L.Amount'), 'Add'), item('vOut', '|', 'Add'), item('vOut', ref('L.CloseDate'), 'Add'), item('vOut', '|', 'Add')], 'L')])],
  { two: go("'vRows' => new List<Opportunity>{new Opportunity(Amount = 1234567.0625, CloseDate = Date.newInstance(2027, 8, 4)), new Opportunity(Amount = -2.5, CloseDate = Date.newInstance(2027, 12, 25))}") });
ask(183, 'P_Record', [on('Account', 'RecordBeforeSave', ['Name', 'hqP_Record'], 'A'), assign('A', [item('$Record.Description', ref('$Record.AnnualRevenue')), item('$Record.Site', ref('$Record.NumberOfEmployees'))])],
  each(['1234567.5', '0.0025', '-3'], (value) => `insert new Account(Name = 'hqP_Record', AnnualRevenue = ${value}, NumberOfEmployees = 45000); for (Account a : [SELECT Description, Site FROM Account WHERE Name = 'hqP_Record']) Hq_T.say(a.Description + ' / ' + a.Site);`));

for (const [n, type, scale, expression] of [['Num0', 'Number', 0, '2.5'], ['Num3', 'Number', 3, '-10000 / 3'], ['Cur1', 'Currency', 1, '1000000 + 0.25'], ['Day', 'Date', 0, 'DATE(2027, 7, 4) + 1'], ['Moment', 'DateTime', 0, 'DATETIMEVALUE("2027-07-04 00:30:00")'], ['Yes', 'Boolean', 0, '1 > 2']] as const)
  ask(183, `P_Fx_${n}`, [formula('Fx', type, expression, scaled(type, scale)), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('Fx'))])], { run: go("'vRow' => new Case()", 'vRow') });
for (const [n, value] of [['half', { numberValue: '2.0625' }], ['neg', { numberValue: '-1000.0005' }], ['big', { numberValue: '1234567890.1239' }], ['zeros', { numberValue: '0.000' }], ['day', { dateValue: '2027-01-05' }], ['moment', { dateTimeValue: '2027-07-04T00:05:00.000Z' }], ['no', { booleanValue: false }]] as const)
  ask(183, `P_Lit_${n}`, [rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', value)])], { run: go("'vRow' => new Case()", 'vRow') });
for (const [n, value] of [['day', { dateValue: '2027-01-05' }], ['moment', { dateTimeValue: '2027-07-04T23:05:00.000Z' }]] as const)
  for (const field of ['Stamp__c', 'Day__c'])
    ask(183, `P_Lit_${n}_${field.slice(0, 3)}`, [rec('vRow', 'Sb_UiData__c'), start('A'), assign('A', [item(`vRow.${field}`, value)])], { run: go("'vRow' => new Sb_UiData__c()", 'vRow') });

ask(183, 'P_Create', [start('Do'), { recordCreates: [{ name: 'Do', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hqP_Create' }, { field: 'Site', value: { numberValue: '4321.0625' } }, { field: 'Description', value: { dateValue: '2027-09-02' } }] }] }],
  { run: go('', '', '', "for (Account a : [SELECT Description, Site FROM Account WHERE Name = 'hqP_Create']) Hq_T.say(a.Description + ' / ' + a.Site);") });

ask(183, 'P_Today', [rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('$Flow.CurrentDate'))])],
  { run: "Flow.Interview iv = Flow.Interview.createInterview(F, new Map<String, Object>{'vRow' => new Case()}); iv.start(); String got = ((Case) iv.getVariableValue('vRow')).Description; Hq_T.say('long month date ' + (got == Datetime.now().format('MMMM d, yyyy')));" });

const user = (zone: string, locale: string, language: string) =>
  `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = '${zone}', LocaleSidKey = '${locale}', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = '${language}');`;
const users = {
  us_au: ['Australia/Adelaide', 'en_US', 'en_US'], da_la: ['America/Los_Angeles', 'da_DK', 'da'], gb_nz: ['Pacific/Auckland', 'en_GB', 'en_US'], de_in: ['Asia/Kolkata', 'de_DE', 'de'], fr_hn: ['Pacific/Honolulu', 'fr_FR', 'fr'],
  jp_uk: ['Europe/London', 'ja_JP', 'ja'], in_sp: ['America/Sao_Paulo', 'en_IN', 'en_US'], ca_dk: ['Europe/Copenhagen', 'en_CA', 'en_US'], ch_tk: ['Asia/Tokyo', 'de_CH', 'de'],
  es: ['Europe/Madrid', 'es_ES', 'es'], br: ['America/Sao_Paulo', 'pt_BR', 'pt_BR'], it: ['Europe/Rome', 'it_IT', 'en_US'], au: ['Australia/Sydney', 'en_AU', 'en_US'],
} as const;
for (const [name, type, object, field, value] of [
  ['P_UNum', 'Number', 'Case', 'Description', '-9876543.125'], ['P_UCur', 'Currency', 'Case', 'Description', '-98765432.005'], ['P_UDay', 'Date', 'Case', 'Description', 'Date.newInstance(2027, 3, 23)'],
  ['P_UDay1', 'Date', 'Case', 'Description', 'Date.newInstance(2027, 3, 4)'], ['P_UMoment', 'DateTime', 'Case', 'Description', 'Datetime.newInstanceGmt(2027, 3, 19, 1, 4, 0)'], ['P_UBool', 'Boolean', 'Case', 'Description', 'false'],
  ['P_UStamp', 'Date', 'Sb_UiData__c', 'Stamp__c', 'Date.newInstance(2027, 6, 30)'], ['P_UDown', 'DateTime', 'Sb_UiData__c', 'Day__c', 'Datetime.newInstanceGmt(2027, 6, 30, 23, 30, 0)'], ['P_UEarly', 'DateTime', 'Sb_UiData__c', 'Day__c', 'Datetime.newInstanceGmt(2027, 6, 30, 0, 30, 0)'],
] as const)
  ask(183, name, [v('vIn', type, scaled(type, 2)), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'))])],
    Object.fromEntries(Object.entries(users).map(([who, [zone, locale, language]]) => [who, `${user(zone, locale, language)} System.runAs(u) { ${go(`'vIn' => ${value}, 'vRow' => new ${object}()`, 'vRow')} }`])));
for (const [name, value] of [['P_ULitNum', { numberValue: '7654321.0625' }]] as const)
  ask(183, name, [rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', value)])],
    Object.fromEntries(Object.entries(users).map(([who, [zone, locale, language]]) => [who, `${user(zone, locale, language)} System.runAs(u) { ${go("'vRow' => new Case()", 'vRow')} }`])));
ask(183, 'P_UField', [rec('vFrom', 'Opportunity'), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('vFrom.Amount'))])],
  Object.fromEntries(Object.entries(users).map(([who, [zone, locale, language]]) => [who, `${user(zone, locale, language)} System.runAs(u) { ${go("'vFrom' => new Opportunity(Amount = -7654321.0625), 'vRow' => new Case()", 'vRow')} }`])));

const wholes = ['4294967296.9', '-4294967297.9', '3000000000.5', '-3000000000.5', '9999999999999.99', '-0.0001', '41.999'];
for (const type of ['Number', 'Currency']) into(`P_Lead_${type.slice(0, 3)}`, type, 3, 'Lead', 'NumberOfEmployees', wholes);
into('P_Whole', 'Number', 2, 'Sb_UiData__c', 'Whole__c', ['-7.75', '99.99', '0.01']);
into('P_Score', 'Number', 2, 'Sb_Flow__c', 'Score__c', ['-7.75', '99.99']);

into('P_DownDay', 'DateTime', 0, 'Opportunity', 'CloseDate', ['Datetime.newInstanceGmt(2027, 12, 31, 23, 59, 59)', 'Datetime.newInstanceGmt(2028, 1, 1, 0, 0, 0)', 'Datetime.newInstanceGmt(1969, 12, 31, 12, 0, 0)']);
into('P_UpStamp', 'Date', 0, 'Sb_UiData__c', 'Stamp__c', ['Date.newInstance(2028, 2, 29)', 'Date.newInstance(1969, 12, 31)', 'null']);

for (const [type, value] of [['String', "'abc'"], ['Number', '-0.5'], ['Currency', '1234567.5'], ['Date', 'Date.newInstance(2027, 2, 3)'], ['DateTime', 'Datetime.newInstanceGmt(2027, 2, 3, 22, 1, 0)'], ['Boolean', 'false'], ['Picklist', "'Other'"]] as const)
  into(`P_Time_${type}`, type, 3, 'Sb_UiData__c', 'At__c', [value]);
for (const [to, object, field, operator] of [['title', 'Contact', 'Title', 'Assign'], ['add', 'Account', 'Site', 'Add']] as const)
  ask(183, `P_TimeOut_${to}`, [rec('vFrom', 'Sb_UiData__c'), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vFrom.At__c'), operator)])],
    { given: go(`'vFrom' => new Sb_UiData__c(At__c = Time.newInstance(23, 0, 0, 0)), 'vRow' => new ${object}()`, 'vRow'), nothing: go(`'vFrom' => new Sb_UiData__c(), 'vRow' => new ${object}()`, 'vRow') });

for (const field of ['Yes__c', 'Day__c']) into(`P_Unset_${field.slice(0, 3)}`, 'String', 0, 'Sb_UiData__c', field, ["'true'"]);
ask(183, 'P_EmptyFields', [rec('vFrom', 'Sb_UiData__c'), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Subject', ref('vFrom.Yes__c')), item('vRow.Description', ref('vFrom.Day__c'))])],
  { nothing: go("'vFrom' => new Sb_UiData__c(), 'vRow' => new Case()", 'vRow'), given: go("'vFrom' => new Sb_UiData__c(Yes__c = false, Day__c = Date.newInstance(2027, 4, 1)), 'vRow' => new Case()", 'vRow') });

for (const [type, field] of [['String', 'Amount__c'], ['Boolean', 'Amount__c'], ['Date', 'Money__c'], ['Number', 'Yes__c'], ['Number', 'Day__c'], ['String', 'Whole__c'], ['Picklist', 'Stamp__c']] as const)
  into(`P_Ref_${type}_${field.slice(0, 3)}`, type, 2, 'Sb_UiData__c', field, ['null']);
for (const type of ['Date', 'DateTime', 'Boolean', 'String']) into(`P_Ref_${type}_Lead`, type, 0, 'Lead', 'NumberOfEmployees', ['null']);
ask(183, 'P_ParentRecord', [on('Case', 'RecordBeforeSave', ['Subject', 'hqP_Parent'], 'A'), assign('A', [item('$Record.Description', ref('$Record.Account.AnnualRevenue'))])],
  each(['2500000.0625', '-4.5'], (value) => `Account a = new Account(Name = 'hqP_Owner', AnnualRevenue = ${value}); insert a; insert new Case(Subject = 'hqP_Parent', AccountId = a.Id); for (Case c : [SELECT Description FROM Case WHERE Subject = 'hqP_Parent']) Hq_T.say(c.Description);`));
into('P_Spaced', 'String', 0, 'Contact', 'Title', ["' spaced '"]);
ask(183, 'P_SpacedOut', [v('vIn', 'Picklist'), v('vStr', 'String'), v('vOut', 'String'), start('A'), assign('A', [item('vOut', ref('vIn')), item('vOut', ref('vStr'), 'Add')])],
  { run: go("'vIn' => ' p ', 'vStr' => ' s '", 'vOut') });
