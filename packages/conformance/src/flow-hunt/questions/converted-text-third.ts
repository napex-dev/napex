// The third held-out questions for the text a flow writes: negative zeros of formulas, halves of the day, empty checkboxes, literals by text type, parent fields, subflow inputs and entry conditions (#183).
import { ask, assign, child, cond, formula, item, on, rec, ref, start, template, v } from '../ask.ts';
import { go } from '../fixtures.ts';

const scaled = (type: string, scale = 2) => (type === 'Number' || type === 'Currency' ? { scale } : {});
const marked = (source: string) => [item('vOut', '['), item('vOut', ref(source), 'Add'), item('vOut', ']', 'Add')];
const held = (source: string) => [item('vOut', ref(source))];
const user = (zone: string, locale: string, language: string) =>
  `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = '${zone}', LocaleSidKey = '${locale}', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = '${language}');`;
const asUser = (zone: string, locale: string, language: string, run: string) => `${user(zone, locale, language)} System.runAs(u) { ${run} }`;

for (const [n, formulaType, formulaScale, expression, type, scale] of [
  ['CurCur', 'Currency', 2, '0 - 0.003', 'Currency', 2], ['CurFine', 'Currency', 4, '0 - 0.0003', 'Currency', 2], ['CurWide', 'Currency', 2, '0 - 0.003', 'Currency', 4], ['CurNum', 'Currency', 2, '0 - 0.003', 'Number', 2], ['NumCur', 'Number', 2, '0 - 0.003', 'Currency', 2], ['NumNum', 'Number', 3, '0 - 0.0002', 'Number', 1], ['CurZero', 'Currency', 0, '0 - 0.4', 'Currency', 0], ['CurKept', 'Currency', 2, '0 - 0.006', 'Currency', 2], ['CurProduct', 'Currency', 2, '-1 * 0', 'Currency', 2],
] as const) {
  ask(183, `R_Neg_${n}`, [formula('Fx', formulaType, expression, { scale: formulaScale }), v('vHeld', type, { scale }), rec('vRow', 'Task'), v('vOut', 'String'), start('A'), assign('A', [item('vHeld', ref('Fx')), item('vRow.Description', ref('vHeld')), ...held('vHeld')])],
    { run: go("'vRow' => new Task()", 'vRow,vOut') });
}
ask(183, 'R_Neg_Direct', [formula('Fx', 'Currency', '0 - 0.003', { scale: 2 }), v('vOut', 'String'), start('A'), assign('A', held('Fx'))], { run: go() });
ask(183, 'R_Neg_Default', [formula('Fx', 'Currency', '0 - 0.003', { scale: 2 }), v('vHeld', 'Currency', { scale: 2, value: ref('Fx') }), v('vOut', 'String'), start('A'), assign('A', held('vHeld'))], { run: go() });
ask(183, 'R_Neg_Sum', [v('vHeld', 'Currency', { scale: 2 }), v('vOut', 'String'), start('A'), assign('A', [item('vHeld', { numberValue: '-0.003' }, 'Add'), ...held('vHeld')])], { run: go("'vHeld' => 0") });

const numbers = ['-55555.55555', '0.125', '1000.9995', '-0.00005', '808'];
for (const [type, scale] of [['Number', 1], ['Number', 5], ['Currency', 5], ['Currency', 0]] as const)
  ask(183, `R_Num_${type.slice(0, 3)}${scale}`, [v('vIn', type, { scale }), v('vOut', 'String'), start('A'), assign('A', held('vIn'))], Object.fromEntries(numbers.map((value, i) => [`r${i}`, go(`'vIn' => ${value}`)])));
for (const [object, field, values] of [['Campaign', 'BudgetedCost', ['555.5555', '-0.0025', '120000']], ['Asset', 'Quantity', ['3.5005', '-8.0015']], ['Sb_UiData__c', 'Ratio__c', ['12.5', '0.0005']], ['Sb_UiData__c', 'Money__c', ['-4000.0045']], ['Contract', 'ContractTerm', ['1200']]] as const)
  ask(183, `R_NumField_${field.replace('__c', '').slice(0, 5)}`, [rec('vFrom', object), v('vOut', 'String'), start('A'), assign('A', marked(`vFrom.${field}`))], Object.fromEntries(values.map((value, i) => [`r${i}`, go(`'vFrom' => new ${object}(${field} = ${value})`)])));
for (const [n, value] of [['odd', '5555.5555'], ['even', '-5555.5565'], ['tiny', '-0.0002']] as const)
  ask(183, `R_NumLit_${n}`, [v('vOut', 'String'), rec('vRow', 'Task'), start('A'), assign('A', [item('vOut', { numberValue: value }), item('vRow.Description', { numberValue: value })])], { run: go("'vRow' => new Task()", 'vRow,vOut') });

const moments = { am: 'Datetime.newInstanceGmt(2030, 8, 14, 3, 7, 0)', pm: 'Datetime.newInstanceGmt(2030, 8, 14, 16, 7, 0)' };
for (const [locale, language] of [['en_US', 'fr'], ['en_US', 'es'], ['en_US', 'da'], ['en_US', 'de'], ['en_US', 'ja'], ['en_US', 'it'], ['en_US', 'pt_BR'], ['en_US', 'es_MX'], ['en_US', 'sv'], ['en_CA', 'es'], ['en_CA', 'da'], ['en_IN', 'fr'], ['en_IN', 'es'], ['en_CA', 'en_GB'], ['en_IN', 'en_GB'], ['en_US', 'en_GB']] as const)
  ask(183, `R_Half_${locale}_${language}`, [v('vIn', 'DateTime'), v('vOut', 'String'), start('A'), assign('A', held('vIn'))],
    Object.fromEntries(Object.entries(moments).map(([key, value]) => [key, asUser('GMT', locale, language, go(`'vIn' => ${value}`))])));
ask(183, 'R_Month', [v('vIn', 'Date'), v('vOut', 'String'), start('A'), assign('A', held('vIn'))],
  Object.fromEntries(([['en_GB', 'fr', 8], ['de_DE', 'da', 3], ['en_CA', 'de', 12], ['da_DK', 'de', 1], ['fr_FR', 'en_US', 2]] as const).map(([locale, language, month]) => [`${locale}_${language}`, asUser('Asia/Seoul', locale, language, go(`'vIn' => Date.newInstance(2030, ${month}, 5)`))])));

const timed = "'vFrom' => new Sb_UiData__c(At__c = Time.newInstance(12, 30, 0, 0))";
for (const [n, target, operator] of [['str', 'vOut', 'Assign'], ['add', 'vOut', 'Add'], ['desc', 'vRow.Description', 'Assign']] as const)
  ask(183, `R_Time_${n}`, [rec('vFrom', 'Sb_UiData__c'), v('vOut', 'String', { value: 'was' }), rec('vRow', 'Task'), start('A'), assign('A', [item(target, ref('vFrom.At__c'), operator)])], { given: go(`${timed}, 'vRow' => new Task()`, 'vOut,vRow'), nothing: go("'vFrom' => new Sb_UiData__c(), 'vRow' => new Task()", 'vOut,vRow') });

for (const [object, field] of [['Lead', 'DoNotCall'], ['Sb_UiData__c', 'Yes__c'], ['Contact', 'HasOptedOutOfFax'], ['Campaign', 'IsActive'], ['Case', 'IsEscalated']] as const) {
  const check = { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vOut', 'IsNull', { booleanValue: true })], connector: 'Yes' }] }] };
  ask(183, `R_Unset_${field.replace('__c', '').slice(0, 8)}`, [rec('vFrom', object), v('vOut', 'String', { value: 'was' }), v('vNull', 'String', { value: 'no' }), start('A'), assign('A', [item('vOut', ref(`vFrom.${field}`))], 'D'), check, assign('Yes', [item('vNull', 'yes')])],
    { fresh: go(`'vFrom' => new ${object}()`, 'vOut,vNull'), given: go(`'vFrom' => new ${object}(${field} = false)`, 'vOut,vNull'), nulled: go(`'vFrom' => new ${object}(${field} = null)`, 'vOut,vNull') });
  ask(183, `R_UnsetAdd_${field.replace('__c', '').slice(0, 8)}`, [rec('vFrom', object), v('vOut', 'String'), start('A'), assign('A', marked(`vFrom.${field}`))], { fresh: go(`'vFrom' => new ${object}()`) });
}

for (const type of ['Picklist', 'Multipicklist'])
  ask(183, `R_Trim_${type}`, [v('vIn', type), v('vOut', 'String'), start('A'), assign('A', marked('vIn'))], { inner: go("'vIn' => '\\n a  b \\t'"), spaces: go("'vIn' => ' \\r '"), wide: go("'vIn' => ' \\u2003x\\u2003 '") });
for (const [object, field] of [['Contract', 'ContractTerm'], ['Account', 'NumberOfEmployees']] as const)
  ask(183, `R_Int_${field.slice(0, 6)}`, [v('vIn', 'Number', { scale: 2 }), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'))])], Object.fromEntries(['8589934597.75', '-8589934597.75', '-12.99'].map((value, i) => [`r${i}`, go(`'vIn' => ${value}, 'vRow' => new ${object}()`, 'vRow')])));
ask(183, 'R_Days', [v('vDay', 'Date'), v('vAt', 'DateTime'), rec('vRow', 'Task'), rec('vAsset', 'Asset'), start('A'), assign('A', [item('vRow.ReminderDateTime', ref('vDay')), item('vRow.ActivityDate', ref('vAt')), item('vAsset.PurchaseDate', ref('vAt'))])],
  { ny: asUser('Asia/Tokyo', 'en_US', 'en_US', go("'vDay' => Date.newInstance(2030, 9, 9), 'vAt' => Datetime.newInstanceGmt(2030, 9, 9, 22, 0, 0), 'vRow' => new Task(), 'vAsset' => new Asset()", 'vRow,vAsset')) });

const literals = { num: { numberValue: '42.5' }, yes: { booleanValue: true }, day: { dateValue: '2030-02-03' } } as const;
const texts = [['Lead', 'Rating'], ['Lead', 'Phone'], ['Lead', 'Email'], ['Lead', 'Website'], ['Lead', 'Description'], ['Lead', 'Industry']] as const;
for (const [kind, value] of Object.entries(literals))
  for (const [object, field] of texts) {
    const n = `${field}_${kind}`;
    const made = `hqR_C_${n}`, fired = `hqR_B_${n}`;
    const read = (name: string) => `for (Lead x : [SELECT ${field} FROM Lead WHERE Company = '${name}']) Hq_T.say('[' + x.${field} + ']');`;
    ask(183, `R_LitCreate_${n}`, [start('Do'), { recordCreates: [{ name: 'Do', object, inputAssignments: [{ field: 'LastName', value: 'hq' }, { field: 'Company', value: made }, { field, value }] }] }], { run: go('', '', '', read(made)) });
    ask(183, `R_LitBefore_${n}`, [on('Lead', 'RecordBeforeSave', ['Company', fired], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: '$Record', inputAssignments: [{ field, value }] }] }], { run: `try { insert new Lead(LastName = 'hq', Company = '${fired}'); } catch (Exception e) { Hq_T.say(Hq_T.err(e)); } ${read(fired)}` });
  }
for (const field of ['Tags__c', 'Flagged__c', 'Memo__c', 'Call__c']) {
  ask(183, `R_LitCreate_${field.replace('__c', '').slice(0, 4)}`, [rec('vOut', 'Sb_UiData__c'), start('Do'), { recordCreates: [{ name: 'Do', object: 'Sb_UiData__c', inputAssignments: [{ field: 'Whole__c', value: { numberValue: '6161' } }, { field, value: { numberValue: '42.5' } }] }] }],
    { run: go('', '', '', `for (Sb_UiData__c x : [SELECT ${field} FROM Sb_UiData__c WHERE Whole__c = 6161]) Hq_T.say('[' + x.${field} + ']');`) });
  ask(183, `R_LitUpdate_${field.replace('__c', '').slice(0, 4)}`, [start('Do'), { recordUpdates: [{ name: 'Do', object: 'Sb_UiData__c', filterLogic: 'and', filters: [{ field: 'Whole__c', operator: 'EqualTo', value: { numberValue: '6262' } }], inputAssignments: [{ field, value: { numberValue: '42.5' } }] }] }],
    { run: go('', '', 'insert new Sb_UiData__c(Whole__c = 6262);', `for (Sb_UiData__c x : [SELECT ${field} FROM Sb_UiData__c WHERE Whole__c = 6262]) Hq_T.say('[' + x.${field} + ']');`) });
}
for (const [kind, value] of Object.entries(literals)) {
  const made = `hqR_L_${kind}`;
  ask(183, `R_Lookup_Create_${kind}`, [start('Do'), { recordCreates: [{ name: 'Do', object: 'Contact', inputAssignments: [{ field: 'LastName', value: made }, { field: 'AccountId', value }] }] }], { run: go('', '', '', `for (Contact x : [SELECT AccountId FROM Contact WHERE LastName = '${made}']) Hq_T.say('[' + x.AccountId + ']');`) });
  ask(183, `R_Lookup_Assign_${kind}`, [rec('vRow', 'Contact'), start('A'), assign('A', [item('vRow.ReportsToId', value)])], { run: go("'vRow' => new Contact()", 'vRow') });
  ask(183, `R_Lookup_Before_${kind}`, [on('Contact', 'RecordBeforeSave', ['LastName', `hqR_LB_${kind}`], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: '$Record', inputAssignments: [{ field: 'ReportsToId', value }] }] }], { run: `insert new Contact(LastName = 'hqR_LB_${kind}'); for (Contact x : [SELECT ReportsToId FROM Contact WHERE LastName = 'hqR_LB_${kind}']) Hq_T.say('[' + x.ReportsToId + ']');` });
}

const parentOf = (name: string, object: string, reference: string, runs: Record<string, string>) =>
  ask(183, name, [rec('vFrom', object), v('vOut', 'String', { value: 'was' }), start('A'), assign('A', [item('vOut', ref(reference))])], runs);
const acc = "Account a = new Account(Name = 'hqR_A', Phone = '555', BillingCity = 'Aarhus', Website = 'x.dk', Type = 'Prospect'); insert a;";
for (const [n, object, make, lookup, parentField] of [
  ['CtPhone', 'Contact', "Contact c = new Contact(LastName = 'hqR', AccountId = a.Id); insert c;", 'Account', 'Phone'],
  ['CtCity', 'Contact', "Contact c = new Contact(LastName = 'hqR', AccountId = a.Id); insert c;", 'Account', 'BillingCity'],
] as const) {
  parentOf(`R_Up_${n}`, object, `vFrom.${lookup}.${parentField}`, {
    stale: go("'vFrom' => new Contact(Id = c.Id)", 'vOut', `${acc} ${make}`),
    nulled: go("'vFrom' => new Contact(Id = c.Id, AccountId = null)", 'vOut', `${acc} ${make}`),
    byId: go("'vFrom' => new Contact(AccountId = a.Id)", 'vOut', acc),
    both: go("'vFrom' => new Contact(Id = c.Id, AccountId = a.Id)", 'vOut', `${acc} ${make}`),
    queried: go("'vFrom' => q", 'vOut', `${acc} ${make} Contact q = [SELECT ${lookup}.${parentField} FROM Contact WHERE Id = :c.Id];`),
    queriedOther: go("'vFrom' => q", 'vOut', `${acc} ${make} Contact q = [SELECT ${lookup}.Name FROM Contact WHERE Id = :c.Id];`),
    queriedKey: go("'vFrom' => q", 'vOut', `${acc} ${make} Contact q = [SELECT AccountId FROM Contact WHERE Id = :c.Id];`),
    noKey: go("'vFrom' => q", 'vOut', `${acc} ${make} Contact q = [SELECT LastName FROM Contact WHERE Id = :c.Id];`),
    nullParent: go("'vFrom' => q", 'vOut', `insert new Contact(LastName = 'hqR_N'); Contact q = [SELECT ${lookup}.${parentField} FROM Contact WHERE LastName = 'hqR_N'];`),
    nullKey: go("'vFrom' => q", 'vOut', `insert new Contact(LastName = 'hqR_M'); Contact q = [SELECT AccountId FROM Contact WHERE LastName = 'hqR_M'];`),
    noSuch: go("'vFrom' => new Contact(AccountId = '001000000000000AAA')"),
    deleted: go("'vFrom' => new Contact(AccountId = a.Id)", 'vOut', `${acc} delete a;`),
  });
}
for (const field of ['AccountNumber', 'Sic', 'Type', 'Website', 'Description', 'TickerSymbol', 'Ownership'])
  parentOf(`R_UpField_${field.replace('__c', '').slice(0, 8)}`, 'Opportunity', `vFrom.Account.${field}`, {
    byId: go("'vFrom' => new Opportunity(AccountId = a.Id)", 'vOut', `Account a = new Account(Name = 'hqR_F'); insert a;`),
    queried: go("'vFrom' => q", 'vOut', `Account a = new Account(Name = 'hqR_G'); insert a; insert new Opportunity(Name = 'hqR_G', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1), AccountId = a.Id); Opportunity q = [SELECT Account.${field} FROM Opportunity WHERE Name = 'hqR_G'];`),
  });
parentOf('R_UpCustom', 'Sb_Formula__c', 'vFrom.Parent__r.Ext__c', {
  byId: go("'vFrom' => new Sb_Formula__c(Parent__c = p.Id)", 'vOut', "Sb_Parent__c p = new Sb_Parent__c(Name = 'hqR', Ext__c = 'ext'); insert p;"),
  noKey: go("'vFrom' => new Sb_Formula__c()"),
  noSuch: go("'vFrom' => new Sb_Formula__c(Parent__c = 'a00000000000000AAA')"),
});
parentOf('R_UpReports', 'Contact', 'vFrom.ReportsTo.Title', {
  byId: go("'vFrom' => new Contact(ReportsToId = b.Id)", 'vOut', "Contact b = new Contact(LastName = 'hqR_boss', Title = 'Chief'); insert b;"),
  savedEmpty: go("'vFrom' => c", 'vOut', "Contact c = new Contact(LastName = 'hqR_e'); insert c;"),
});
const saved = "Contact c = new Contact(LastName = 'hqR_S'); insert c;";
const fed = (name: string, parts: readonly object[]) => ask(183, name, [rec('vFrom', 'Contact'), v('vOut', 'String', { value: 'was' }), ...parts],
  { unsaved: go("'vFrom' => new Contact()"), saved: go("'vFrom' => c", 'vOut', saved) });
fed('R_El_Decision', [start('D'), { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vFrom.Account.Name', 'IsNull', { booleanValue: true })], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')])]);
fed('R_El_Equal', [start('D'), { decisions: [{ name: 'D', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vFrom.Account.Name', 'EqualTo', { stringValue: 'z' })], connector: 'Yes' }] }] }, assign('Yes', [item('vOut', 'yes')])]);
fed('R_El_Formula', [formula('Fx', 'String', '{!vFrom.Account.Name}'), start('A'), assign('A', [item('vOut', ref('Fx'))])]);
fed('R_El_Template', [template('Tx', 'n={!vFrom.Account.Name}'), start('A'), assign('A', [item('vOut', ref('Tx'))])]);
fed('R_El_Add', [start('A'), assign('A', [item('vOut', ref('vFrom.Account.Name'), 'Add')])]);
fed('R_El_Filter', [start('G'), { recordLookups: [{ name: 'G', object: 'Account', filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: ref('vFrom.Account.Name') }], getFirstRecordOnly: true, storeOutputAutomatically: true }] }]);
fed('R_El_Create', [start('Do'), { recordCreates: [{ name: 'Do', object: 'Task', inputAssignments: [{ field: 'Subject', value: ref('vFrom.Account.Name') }] }] }]);
fed('R_El_Subflow', [start('Kid'), { subflows: [{ name: 'Kid', flowName: child(183, 'R_Kid_Up', [v('vIn', 'String'), v('vOut', 'String'), start('A'), assign('A', marked('vIn'))]), inputAssignments: [{ name: 'vIn', value: ref('vFrom.Account.Name') }], outputAssignments: [{ name: 'vOut', assignToReference: 'vOut' }] }] }]);

const kid = child(183, 'R_Kid', [v('vIn', 'String'), v('vOut', 'String'), v('vNull', 'String', { value: 'no' }), start('D'), { decisions: [{ name: 'D', defaultConnector: 'A', defaultConnectorLabel: 'no', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('vIn', 'IsNull', { booleanValue: true })], connector: 'Yes' }] }] }, assign('Yes', [item('vNull', 'yes')], 'A'), assign('A', marked('vIn'))]);
const passing = (name: string, parts: readonly object[], value: unknown, runs: Record<string, string>) =>
  ask(183, name, [...parts, v('vOut', 'String'), v('vNull', 'String'), start('Kid'), { subflows: [{ name: 'Kid', flowName: kid, inputAssignments: [{ name: 'vIn', value }], outputAssignments: [{ name: 'vOut', assignToReference: 'vOut' }, { name: 'vNull', assignToReference: 'vNull' }] }] }], runs);
for (const [type, value] of [['Date', 'Date.newInstance(2030, 10, 2)'], ['DateTime', 'Datetime.newInstanceGmt(2030, 10, 2, 21, 5, 0)'], ['Boolean', 'true'], ['Currency', '-0.001']] as const)
  passing(`R_Sub_Var_${type}`, [v('vIn', type, scaled(type))], ref('vIn'), { given: go(`'vIn' => ${value}`, 'vOut,vNull'), nothing: go('', 'vOut,vNull'), da: asUser('Europe/Copenhagen', 'da_DK', 'da', go(`'vIn' => ${value}`, 'vOut,vNull')) });
for (const [object, field, value] of [['Task', 'ActivityDate', 'Date.newInstance(2030, 11, 30)'], ['Task', 'ReminderDateTime', 'Datetime.newInstanceGmt(2030, 11, 30, 13, 0, 0)'], ['Lead', 'DoNotCall', 'true'], ['Campaign', 'BudgetedCost', '65432.0125'], ['Sb_UiData__c', 'At__c', 'Time.newInstance(8, 0, 0, 0)'], ['Account', 'Rating', "' Hot '"], ['Campaign', 'IsActive', 'false']] as const)
  passing(`R_Sub_Field_${field.replace('__c', '').slice(0, 8)}`, [rec('vFrom', object)], ref(`vFrom.${field}`), { given: go(`'vFrom' => new ${object}(${field} = ${value})`, 'vOut,vNull'), fresh: go(`'vFrom' => new ${object}()`, 'vOut,vNull') });
for (const [n, value] of Object.entries(literals)) passing(`R_Sub_Lit_${n}`, [], value, { run: go('', 'vOut,vNull') });
passing('R_Sub_LitMoment', [], { dateTimeValue: '2030-02-03T15:45:00.000Z' }, { run: go('', 'vOut,vNull') });
passing('R_Sub_FxDay', [formula('Fx', 'Date', 'DATE(2030, 4, 6)')], ref('Fx'), { run: go('', 'vOut,vNull') });
passing('R_Sub_FxYes', [formula('Fx', 'Boolean', '2 > 1')], ref('Fx'), { run: go('', 'vOut,vNull') });
passing('R_Sub_FxNeg', [formula('Fx', 'Currency', '0 - 0.003', { scale: 2 })], ref('Fx'), { run: go('', 'vOut,vNull') });

const eq = (field: string, value: string) => ({ field, operator: 'EqualTo', value: { stringValue: value } });
const later = (field: string) => ({ field, operator: 'GreaterThan', value: { dateValue: '2090-01-01' } });
const places = {
  contact: { object: 'Contact', one: 'LastName', two: 'Title', day: 'Birthdate', set: 'Department', needed: '' },
  asset: { object: 'Asset', one: 'Name', two: 'SerialNumber', day: 'PurchaseDate', set: 'Description', needed: ', ContactId = k.Id' },
  event: { object: 'Event', one: 'Subject', two: 'Location', day: 'ActivityDate', set: 'Description', needed: ', ActivityDateTime = Datetime.now(), DurationInMinutes = 5' },
  contract: { object: 'Contract', one: 'SpecialTerms', two: 'Description', day: 'CustomerSignedDate', set: 'ShippingCity', needed: ", AccountId = acc.Id, Status = 'Draft'" },
  formulas: { object: 'Sb_Formula__c', one: 'Note__c', two: 'Note__c', day: 'Day__c', set: 'Note__c', needed: '' },
} as const;
const before = { asset: "Account own = new Account(Name = 'hqR_own'); insert own; Contact k = new Contact(LastName = 'hqR_owner', AccountId = own.Id); insert k;", contract: "Account acc = new Account(Name = 'hqR_acc'); insert acc;", contact: '', event: '', formulas: '' } as const;
for (const [n, place, filterLogic, order] of [
  ['and', 'contact', 'and', '1u'], ['andFirst', 'formulas', 'and', 'u1'], ['or', 'asset', 'or', '1u'], ['orFirst', 'event', 'or', 'u1'], ['cAnd', 'contact', '1 AND 2', '1u'], ['cOr', 'contract', '1 OR 2', '1u'], ['cNested', 'contact', '1 AND (2 OR 3)', '12u'], ['cGroup', 'contact', '(1 OR 2) AND 3', '12u'], ['cNot', 'contact', 'NOT(NOT(1)) AND 2', '1u'], ['cReverse', 'contact', '2 AND 1', 'u1'], ['cSkip', 'contact', '1 OR (2 AND 3)', '12u'],
] as const) {
  const gate = `hqR_E_${n}`;
  const { object, one, two, day, set, needed } = places[place];
  const filters = order.split('').map((part) => (part === '1' ? eq(one, gate) : part === '2' ? eq(two, gate) : later(day)));
  const given = (first: string, second: string) => (place === 'formulas' ? `${one} = '${first}'` : `${one} = '${first}', ${two} = '${second}'${needed}`);
  const insert = (first: string, second: string) => `${before[place]} ${object} made = new ${object}(${given(first, second)}); insert made; for (${object} x : [SELECT ${set} FROM ${object} WHERE Id = :made.Id]) Hq_T.say('[' + x.${set} + ']');`;
  const runs = place === 'formulas' ? { gate: [gate, gate], other: ['x', 'x'] } : { both: [gate, gate], firstOnly: [gate, 'x'], secondOnly: ['x', gate], neither: ['x', 'x'] };
  ask(183, `R_Entry_${n}`, [on(object, 'RecordBeforeSave', [one, gate], 'Do', { filterLogic, filters }), { recordUpdates: [{ name: 'Do', inputReference: '$Record', inputAssignments: [{ field: set, value: 'ran' }] }] }],
    Object.fromEntries(Object.entries(runs).map(([key, [first, second]]) => [key, insert(first!, second!)])));
}
