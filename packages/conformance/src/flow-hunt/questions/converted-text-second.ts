// The second held-out questions for the text a flow writes: trimmed inputs, adding nothing, parents, literals in record elements and text variables (#183).
import { ask, assign, child, formula, item, list, on, rec, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const scaled = (type: string) => (type === 'Number' || type === 'Currency' ? { scale: 2 } : {});
const marked = (source: string) => [item('vOut', '['), item('vOut', ref(source), 'Add'), item('vOut', ']', 'Add')];

const edges: Record<string, string> = {
  crlf: "'\\r\\nmid\\r\\n'", feed: "'\\fmid\\f'", nbsp: "'\\u00a0mid\\u00a0'", ideographic: "'\\u3000mid\\u3000'", layered: "' \\t \\n mid \\n \\t '", onlyBreaks: "'\\r\\n\\t'", empty: "''", control: "'\\u0001mid\\u001f'", nothing: 'null',
};
for (const type of ['Picklist', 'Multipicklist', 'String']) {
  ask(183, `Q_Edge_${type}`, [v('vIn', type), v('vOut', 'String'), v('vNull', 'String'), start('A'), assign('A', marked('vIn'))],
    Object.fromEntries(Object.entries(edges).map(([key, value]) => [key, `Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vIn' => ${value}}, 'vOut'); Object got = iv.getVariableValue('vIn'); Hq_T.say(got == null ? 'is null' : 'length ' + ((String) got).length());`])));
  ask(183, `Q_Defaulted_${type}`, [v('vIn', type, { value: ' kept ' }), v('vOut', 'String'), start('A'), assign('A', marked('vIn'))],
    { omitted: go(), nothing: go("'vIn' => null"), blank: go("'vIn' => '  '"), given: go("'vIn' => ' g '") });
  ask(183, `Q_Items_${type}`, [list('vIns', type), list('vOuts', type), start('A'), assign('A', [item('vOuts', ref('vIns'))])],
    { two: `Flow.Interview iv = Hq_T.go(F, new Map<String, Object>{'vIns' => new List<String>{' a ', '   '}}, ''); for (Object o : (List<Object>) iv.getVariableValue('vOuts')) Hq_T.say('[' + String.valueOf(o) + ']');` });
}
for (const type of ['Picklist', 'Multipicklist']) {
  ask(183, `Q_Invoked_${type}`, [v('vIn', type), v('vOut', 'String'), start('A'), assign('A', marked('vIn'))],
    Object.fromEntries([['padded', "'  inv  '"], ['blank', "'   '"]].map(([key, value]) => [key!, `Invocable.Action act = Invocable.Action.createCustomAction('flow', F); act.setInvocationParameter('vIn', ${value}); Invocable.Action.Result r = act.invoke()[0]; Hq_T.say('[' + String.valueOf(r.getOutputParameters().get('vOut')) + ']');`])));
  ask(183, `Q_Typed_${type}`, [v('vIn', type), v('vOut', 'String'), start('A'), assign('A', marked('vIn'))],
    { padded: `Flow.Interview iv = new Flow.Interview.Hq_183_Q_Typed_${type}(new Map<String, Object>{'vIn' => '  typed  '}); iv.start(); Hq_T.say(String.valueOf(iv.getVariableValue('vOut')));` });
}

const adding = (name: string, type: string, object: string, field: string) =>
  ask(183, name, [v('vIn', type, scaled(type)), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'), 'Add')])],
    { unset: go(`'vRow' => new ${object}()`, 'vRow'), held: go(`'vRow' => new ${object}(${field} = 'was')`, 'vRow'), blank: go(`'vRow' => new ${object}(${field} = '')`, 'vRow'), twice: go(`'vIn' => null, 'vRow' => new ${object}(${field} = ' was ')`, 'vRow') });
for (const [type, object, field] of [['String', 'Contact', 'Department'], ['Number', 'Case', 'Subject'], ['Date', 'Lead', 'Title'], ['DateTime', 'Sb_UiData__c', 'Memo__c'], ['Boolean', 'Contact', 'Description'], ['Currency', 'Lead', 'Company']] as const)
  adding(`Q_AddNull_${type}`, type, object, field);
ask(183, 'Q_AddNullBefore', [on('Contact', 'RecordBeforeSave', ['LastName', 'hqQ_AddNull'], 'A'), v('vNone', 'String'), assign('A', [item('$Record.Title', ref('vNone'), 'Add'), item('$Record.Department', ref('vNone'), 'Add')])],
  { run: "insert new Contact(LastName = 'hqQ_AddNull', Department = 'd'); for (Contact c : [SELECT Title, Department FROM Contact WHERE LastName = 'hqQ_AddNull']) Hq_T.say('[' + c.Title + '] [' + c.Department + ']');" });
ask(183, 'Q_AddNullVariable', [v('vText', 'String'), v('vNone', 'String'), v('vDay', 'Date'), start('A'), assign('A', [item('vText', ref('vNone'), 'Add')])],
  { unset: go('', 'vText'), held: go("'vText' => 'was'", 'vText') });

for (const [n, object, field, value] of [
  ['Num', 'Opportunity', 'Amount', '5050505.5050'], ['Low', 'Account', 'AnnualRevenue', '-0.0004'], ['Int', 'Lead', 'NumberOfEmployees', '-4500'], ['Day', 'Opportunity', 'CloseDate', 'Date.newInstance(2029, 10, 6)'],
  ['Moment', 'Sb_UiData__c', 'Stamp__c', 'Datetime.newInstanceGmt(2029, 11, 4, 0, 30, 0)'], ['Yes', 'Sb_UiData__c', 'Yes__c', 'true'], ['Unticked', 'Contact', 'DoNotCall', 'false'], ['Pick', 'Account', 'Industry', "' Energy '"], ['Text', 'Contact', 'Title', "' padded '"],
] as const)
  ask(183, `Q_AddField_${n}`, [rec('vFrom', object), v('vOut', 'String'), start('A'), assign('A', marked(`vFrom.${field}`))],
    { given: go(`'vFrom' => new ${object}(${field} = ${value})`), nothing: go(`'vFrom' => new ${object}()`), queried: go("'vFrom' => q", 'vOut', `${object} q = new ${object}(${field} = ${value}); ${object === 'Opportunity' ? "q.Name = 'hqq'; q.StageName = 'Prospecting'; if (q.CloseDate == null) q.CloseDate = Date.newInstance(2029, 1, 1);" : object === 'Account' ? "q.Name = 'hqq';" : object === 'Lead' ? "q.LastName = 'hqq'; q.Company = 'hqq';" : object === 'Contact' ? "q.LastName = 'hqq';" : ''} insert q; q = [SELECT ${field} FROM ${object} WHERE Id = :q.Id];`) });

const parent = (name: string, object: string, references: readonly string[], runs: Record<string, string>) =>
  ask(183, name, [rec('vFrom', object), v('vOut', 'String'), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref(references[0]!)), ...references.slice(1).map((one) => item('vRow.Subject', ref(one)))])], runs);
for (const [n, object, field, value] of [
  ['Name', 'Case', 'Name', "' Acme '"], ['Int', 'Opportunity', 'NumberOfEmployees', '98000'], ['Money', 'Contact', 'AnnualRevenue', '1000000.0005'], ['Day', 'Case', 'SLAExpirationDate__c', 'null'], ['Text', 'Opportunity', 'Site', 'null'], ['Flag', 'Contact', 'IsDeleted', 'null'],
] as const) if (!field.endsWith('__c'))
  parent(`Q_Up_${n}`, object, [`vFrom.Account.${field}`], { set: go(`'vFrom' => new ${object}(Account = new Account(${value === 'null' ? '' : `${field} = ${value}`})), 'vRow' => new Case()`, 'vRow') });
parent('Q_UpNone', 'Opportunity', ['vFrom.Account.Name'], { unset: go("'vFrom' => new Opportunity(), 'vRow' => new Case()", 'vRow'), idOnly: go("'vFrom' => new Opportunity(AccountId = a.Id), 'vRow' => new Case()", 'vRow', "Account a = new Account(Name = 'hqUp'); insert a;"), noVariable: go("'vRow' => new Case()", 'vRow'), queried: go("'vFrom' => o, 'vRow' => new Case()", 'vRow', "Account a = new Account(Name = 'hqUp2'); insert a; insert new Opportunity(Name = 'hqUp2', StageName = 'Prospecting', CloseDate = Date.newInstance(2029, 1, 1), AccountId = a.Id); Opportunity o = [SELECT Account.Name FROM Opportunity WHERE Name = 'hqUp2'];") });
ask(183, 'Q_UpDecision', [rec('vFrom', 'Case'), v('vOut', 'String'), start('D'), { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [{ leftValueReference: 'vFrom.Account.Site', operator: 'EqualTo', rightValue: { stringValue: 'north' } }], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')])],
  { match: go("'vFrom' => new Case(Account = new Account(Site = 'north'))"), other: go("'vFrom' => new Case(Account = new Account(Site = 'south'))") });

const read = (object: string, key: string, name: string, fields: string) => `for (${object} x : [SELECT ${fields} FROM ${object} WHERE ${key} = '${name}']) Hq_T.say(${fields.split(', ').map((f) => `'[' + x.${f} + ']'`).join(' + ')});`;
const literals: Record<string, Record<string, unknown>> = {
  whole: { numberValue: '77' }, zero: { numberValue: '0.0' }, day: { dateValue: '2029-12-01' }, moment: { dateTimeValue: '2029-12-01T23:30:00.000Z' }, yes: { booleanValue: true }, no: { booleanValue: false },
};
for (const [kind, value] of Object.entries(literals)) {
  const made = `hqQ_C_${kind}`;
  ask(183, `Q_Create_${kind}`, [start('Do'), { recordCreates: [{ name: 'Do', object: 'Contact', inputAssignments: [{ field: 'LastName', value: made }, { field: 'Title', value }, { field: 'Description', value }] }] }],
    { run: go('', '', '', read('Contact', 'LastName', made, 'Title, Description')) });
  const kept = `hqQ_U_${kind}`;
  ask(183, `Q_Update_${kind}`, [start('Do'), { recordUpdates: [{ name: 'Do', object: 'Contact', filterLogic: 'and', filters: [{ field: 'LastName', operator: 'EqualTo', value: kept }], inputAssignments: [{ field: 'Title', value }, { field: 'Description', value }] }] }],
    { run: go('', '', `insert new Contact(LastName = '${kept}', Title = 'was', Description = 'was');`, read('Contact', 'LastName', kept, 'Title, Description')) });
  const fired = `hqQ_B_${kind}`;
  ask(183, `Q_Before_${kind}`, [on('Contact', 'RecordBeforeSave', ['LastName', fired], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: '$Record', inputAssignments: [{ field: 'Title', value }] }] }],
    { run: `insert new Contact(LastName = '${fired}', Title = 'was'); ${read('Contact', 'LastName', fired, 'Title')}` });
}
ask(183, 'Q_Create_required', [start('Do'), { recordCreates: [{ name: 'Do', object: 'Lead', inputAssignments: [{ field: 'LastName', value: { numberValue: '5' } }, { field: 'Company', value: 'hqQ_Req' }] }] }],
  { run: go('', '', '', read('Lead', 'Company', 'hqQ_Req', 'LastName')) });
ask(183, 'Q_Create_long', [start('Do'), { recordCreates: [{ name: 'Do', object: 'Sb_UiData__c', inputAssignments: [{ field: 'Memo__c', value: { numberValue: '12' } }, { field: 'Mail__c', value: { dateValue: '2029-12-01' } }, { field: 'Whole__c', value: { numberValue: '12' } }] }] }],
  { run: go('', '', '', "for (Sb_UiData__c x : [SELECT Memo__c, Mail__c, Whole__c FROM Sb_UiData__c WHERE Whole__c = 12]) Hq_T.say('[' + x.Memo__c + '][' + x.Mail__c + ']');") });

const typed = 'vText';
for (const [type, value] of [['Number', '-8765.4321'], ['Currency', '8765.4'], ['Date', 'Date.newInstance(2029, 5, 9)'], ['DateTime', 'Datetime.newInstanceGmt(2029, 5, 9, 17, 45, 30)'], ['Boolean', 'false']] as const)
  ask(183, `Q_Text_${type}`, [v('vIn', type, scaled(type)), v(typed, 'String'), v('vOut', 'String'), start('A'), assign('A', [item(typed, ref('vIn')), ...marked(typed)])],
    { given: go(`'vIn' => ${value}`, 'vText,vOut'), nothing: go('', 'vText,vOut') });
for (const [n, value] of Object.entries(literals))
  ask(183, `Q_TextLit_${n}`, [v(typed, 'String'), v('vOut', 'String'), start('A'), assign('A', [item(typed, value), ...marked(typed)])], { run: go('', 'vText,vOut') });
for (const [n, object, field, value] of [['Amt', 'Opportunity', 'Amount', '2500.50'], ['Day', 'Contact', 'Birthdate', 'Date.newInstance(2029, 7, 8)'], ['Yes', 'Contact', 'DoNotCall', 'true']] as const)
  ask(183, `Q_TextField_${n}`, [rec('vFrom', object), v(typed, 'String'), v('vOut', 'String'), start('A'), assign('A', [item(typed, ref(`vFrom.${field}`)), ...marked(typed)])],
    { given: go(`'vFrom' => new ${object}(${field} = ${value})`, 'vText,vOut') });
ask(183, 'Q_TextFormula', [formula('Fx', 'Number', '7 / 4'), v(typed, 'String'), v('vOut', 'String'), start('A'), assign('A', [item(typed, ref('Fx')), ...marked(typed)])], { run: go('', 'vText,vOut') });
ask(183, 'Q_TextCompare', [v('vIn', 'Number', { scale: 2 }), v(typed, 'String'), v('vOut', 'String'), start('A'), assign('A', [item(typed, ref('vIn'))], 'D'), { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [{ leftValueReference: typed, operator: 'EqualTo', rightValue: { stringValue: '3.50' } }], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'matched')])],
  { run: go("'vIn' => 3.5", 'vText,vOut') });
ask(183, 'Q_TextSubflow', [v('vIn', 'Number', { scale: 2 }), v('vOut', 'String'), start('Kid'), { subflows: [{ name: 'Kid', flowName: child(183, 'Q_Kid', [v('vIn', 'String'), v('vOut', 'String'), start('A'), assign('A', marked('vIn'))]), storeOutputAutomatically: true, inputAssignments: [{ name: 'vIn', value: ref('vIn') }], connector: 'A' }] }, assign('A', [item('vOut', ref('Kid.vOut'))])],
  { run: go("'vIn' => 1234.5") });

const user = (zone: string, locale: string, language: string) =>
  `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = '${zone}', LocaleSidKey = '${locale}', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = '${language}');`;
const users = {
  us_de: ['Asia/Kathmandu', 'en_US', 'de'], de_fr: ['Europe/Moscow', 'de_CH', 'fr'], dk_en: ['America/Caracas', 'da_DK', 'en_US'], in_da: ['Pacific/Chatham', 'en_IN', 'da'], ca_fr: ['America/St_Johns', 'en_CA', 'fr'],
  jp_da: ['Asia/Dubai', 'ja_JP', 'da'], gb_gb: ['Europe/Dublin', 'en_GB', 'en_GB'], fr_da: ['Africa/Cairo', 'fr_FR', 'da'], us_es: ['America/Lima', 'en_US', 'es'], mx: ['America/Mexico_City', 'es_MX', 'en_US'], nl: ['Europe/Amsterdam', 'nl_NL', 'en_US'],
} as const;
const asUsers = (who: readonly string[], run: string) => Object.fromEntries(who.map((key) => { const [zone, locale, language] = users[key as keyof typeof users]; return [key, `${user(zone, locale, language)} System.runAs(u) { ${run} }`]; }));
const everyone = Object.keys(users);
for (const [n, value] of [['Oct', 'Datetime.newInstanceGmt(2029, 10, 31, 18, 15, 0)'], ['May', 'Datetime.newInstanceGmt(2029, 5, 1, 0, 0, 0)']] as const)
  ask(183, `Q_U_${n}`, [v('vIn', 'DateTime'), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('vIn'))])], asUsers(everyone, go(`'vIn' => ${value}, 'vRow' => new Case()`, 'vRow')));
ask(183, 'Q_U_AddDay', [v('vIn', 'Date'), rec('vRow', 'Contact'), start('A'), assign('A', [item('vRow.Department', ref('vIn'), 'Add')])], asUsers(everyone, go("'vIn' => Date.newInstance(2029, 2, 5), 'vRow' => new Contact(Department = 'd ')", 'vRow')));
const some = ['us_de', 'de_fr', 'dk_en', 'in_da', 'ca_fr', 'gb_gb', 'mx'];
ask(183, 'Q_U_Formula', [formula('FxNum', 'Number', '0 - 1234567.125', { scale: 2 }), formula('FxCur', 'Currency', '0 - 0.001', { scale: 2 }), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('FxNum')), item('vRow.Subject', ref('FxCur'))])], asUsers(some, go("'vRow' => new Case()", 'vRow')));
ask(183, 'Q_U_Sources', [rec('vFrom', 'Opportunity'), rec('vRow', 'Case'), start('A'), assign('A', [item('vRow.Description', ref('vFrom.Probability')), item('vRow.Subject', { numberValue: '-0.0001' }), item('vRow.SuppliedName', ref('vFrom.TotalOpportunityQuantity'), 'Add')])], asUsers(some, go("'vFrom' => new Opportunity(Probability = 1234.5, TotalOpportunityQuantity = -1234567.0035), 'vRow' => new Case()", 'vRow')));
ask(183, 'Q_U_AddString', [rec('vFrom', 'Opportunity'), v('vOut', 'String'), start('A'), assign('A', [item('vOut', ref('vFrom.CloseDate'), 'Add'), item('vOut', '|', 'Add'), item('vOut', ref('vFrom.Amount'), 'Add')])], asUsers(some, go("'vFrom' => new Opportunity(CloseDate = Date.newInstance(2029, 9, 2), Amount = 1234567.25)")));

for (const [n, value] of [['Big', '-12884901889.5'], ['Edge', '-2147483648.9'], ['Small', '-0.99']] as const)
  ask(183, `Q_Int_${n}`, [formula('Fx', 'Number', `0 - ${value.slice(1)}`, { scale: 2 }), rec('vFrom', 'Opportunity'), rec('vRow', 'Event'), start('A'), assign('A', [item('vRow.DurationInMinutes', ref(n === 'Small' ? 'vFrom.Amount' : 'Fx'))])], { run: go(`'vFrom' => new Opportunity(Amount = ${value}), 'vRow' => new Event()`, 'vRow') });
ask(183, 'Q_Days', [formula('FxDay', 'Date', 'DATE(2029, 1, 31)'), rec('vFrom', 'Opportunity'), rec('vRow', 'Sb_UiData__c'), rec('vTo', 'Contact'), start('A'), assign('A', [item('vRow.Day__c', ref('vFrom.CloseDate')), item('vRow.Stamp__c', ref('vFrom.CloseDate')), item('vTo.Birthdate', ref('$Flow.CurrentDateTime')), item('vRow.Day__c', ref('FxDay'))])],
  asUsers(['dk_en', 'in_da'], "Flow.Interview iv = Flow.Interview.createInterview(F, new Map<String, Object>{'vFrom' => new Opportunity(CloseDate = Date.newInstance(2029, 6, 1)), 'vRow' => new Sb_UiData__c(), 'vTo' => new Contact()}); iv.start(); Sb_UiData__c r = (Sb_UiData__c) iv.getVariableValue('vRow'); Contact c = (Contact) iv.getVariableValue('vTo'); Hq_T.say(String.valueOf(r.Day__c) + ' ' + r.Stamp__c.formatGmt('yyyy-MM-dd HH:mm') + ' today ' + (c.Birthdate == Datetime.now().dateGmt()));"));
for (const [to, targets] of [['str', [item('vOut', ref('vFrom.At__c'))]], ['add', [item('vOut', ref('vFrom.At__c'), 'Add')]], ['case', [item('vRow.Description', ref('vFrom.At__c'), 'Add')]]] as const)
  ask(183, `Q_Time_${to}`, [rec('vFrom', 'Sb_UiData__c'), v('vOut', 'String'), rec('vRow', 'Case'), start('A'), assign('A', targets)],
    { given: go("'vFrom' => new Sb_UiData__c(At__c = Time.newInstance(1, 2, 3, 4)), 'vRow' => new Case(Description = 'd')", to === 'case' ? 'vRow' : 'vOut'), nothing: go("'vFrom' => new Sb_UiData__c(), 'vRow' => new Case(Description = 'd')", to === 'case' ? 'vRow' : 'vOut') });
