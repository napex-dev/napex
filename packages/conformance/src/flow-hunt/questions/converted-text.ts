// The text a flow writes for a number, a date or a boolean: more values, scales, sources, elements and running users (#183).
import { ask, assign, formula, item, rec, ref, start, v } from '../ask.ts';
import { go, D10 } from '../fixtures.ts';

const into = (name: string, type: string, more: Record<string, unknown>, object: string, field: string, runs: Record<string, string>) =>
  ask(183, name, [v('vIn', type, more), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'))])],
    Object.fromEntries(Object.entries(runs).map(([k, value]) => [k, go(`'vIn' => ${value}, 'vRow' => new ${object}()`, 'vRow')])));
const nothingBut = (values: readonly string[]) => Object.fromEntries(values.map((value, i) => [`r${i}`, value]));

const numbers = ['0', '1', '-1', '0.5', '1.5', '2.5', '-2.5', '0.125', '0.135', '-0.004', '999.999', '1000', '-1234.5', '1234567.891', '100', '1.10', '123456789012.34'];
for (const type of ['Number', 'Currency']) for (const scale of [0, 1, 2, 5]) into(`${type.slice(0, 3)}Text_${scale}`, type, { scale }, 'Contact', 'Description', nothingBut(numbers));

const wholes = ['13.5', '13.9', '-13.5', '-2.9', '-0.9', '0.5', '1.5', '2147483647', '2147483647.5', '2147483648.0', '-2147483649.0', '99999999999.0'];
for (const scale of [0, 1, 5]) into(`Int_${scale}`, 'Number', { scale }, 'Account', 'NumberOfEmployees', nothingBut(wholes));
for (const scale of [0, 2, 5]) into(`Whole_${scale}`, 'Number', { scale }, 'Sb_UiData__c', 'Whole__c', nothingBut(['12.5', '13.5', '-2.9', '12', '1234567890.5']));

const days = ['1, 1', '2, 28', '3, 9', '4, 5', '5, 31', '6, 1', '7, 4', '8, 15', '9, 30', '10, 10', '11, 2', '12, 31'].map((d) => `Date.newInstance(2026, ${d})`);
const moments = ['1, 1, 0, 0, 0', '1, 1, 8, 0, 0', '3, 8, 9, 59, 59', '3, 8, 10, 0, 0', '6, 15, 19, 0, 0', '7, 4, 7, 0, 59', '10, 10, 20, 9, 0', '11, 1, 8, 30, 0', '11, 1, 9, 30, 0', '12, 31, 23, 59, 59'].map((d) => `Datetime.newInstanceGmt(2026, ${d})`);
into('DayText', 'Date', {}, 'Contact', 'Description', nothingBut([...days, 'Date.newInstance(1999, 12, 31)', 'Date.newInstance(1700, 1, 1)', 'Date.newInstance(999, 5, 5)', 'Date.newInstance(4000, 12, 31)']));
into('MomentText', 'DateTime', {}, 'Contact', 'Description', nothingBut([...moments, 'Datetime.newInstanceGmt(1999, 12, 31, 12, 0, 0)', 'Datetime.newInstanceGmt(999, 5, 5, 12, 0, 0)']));
into('MomentDay', 'DateTime', {}, 'Contact', 'Birthdate', nothingBut(moments));

const user = (zone: string, locale: string, language: string) =>
  `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = '${zone}', LocaleSidKey = '${locale}', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = '${language}');`;
const users = {
  da: ['Europe/Copenhagen', 'da_DK', 'da'], gb: ['Europe/London', 'en_GB', 'en_US'], de: ['Europe/Berlin', 'de_DE', 'de'], us_ny: ['America/New_York', 'en_US', 'en_US'],
  us_fr: ['Asia/Kolkata', 'en_US', 'fr'], fr_en: ['Europe/Paris', 'fr_FR', 'en_US'], jp: ['Asia/Tokyo', 'ja_JP', 'ja'], in_: ['Asia/Kolkata', 'en_IN', 'en_US'], ca: ['America/Toronto', 'en_CA', 'en_US'], ch: ['Europe/Zurich', 'de_CH', 'de'],
} as const;
for (const [name, type, object, field, values] of [
  ['UserNum', 'Number', 'Contact', 'Description', ['1234567.5', '-0.5']], ['UserCur', 'Currency', 'Contact', 'Description', ['1234567.5', '-2.5']], ['UserDay', 'Date', 'Contact', 'Description', [D10]],
  ['UserMoment', 'DateTime', 'Contact', 'Description', ['Datetime.newInstanceGmt(2026, 3, 10, 23, 6, 7)']], ['UserBool', 'Boolean', 'Contact', 'Description', ['true']],
  ['UserStamp', 'Date', 'Sb_UiData__c', 'Stamp__c', [D10]], ['UserBirth', 'DateTime', 'Contact', 'Birthdate', ['Datetime.newInstanceGmt(2026, 3, 10, 23, 6, 7)']], ['UserInt', 'Number', 'Account', 'NumberOfEmployees', ['1234.5']],
] as const) {
  const more = type === 'Number' || type === 'Currency' ? { scale: 2 } : {};
  ask(183, name, [v('vIn', type, more), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'))])],
    Object.fromEntries(Object.entries(users).flatMap(([who, [zone, locale, language]]) => values.map((value, i) => [`${who}${i}`, `${user(zone, locale, language)} System.runAs(u) { ${go(`'vIn' => ${value}, 'vRow' => new ${object}()`, 'vRow')} }`]))));
}

const fields: [string, string, string, string][] = [
  ['Day', 'Contact', 'Birthdate', D10], ['Stamp', 'Sb_UiData__c', 'Stamp__c', 'Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7)'], ['Time', 'Sb_UiData__c', 'At__c', 'Time.newInstance(5, 6, 7, 8)'],
  ['Int', 'Account', 'NumberOfEmployees', '1234'], ['Revenue', 'Account', 'AnnualRevenue', '1234.5'], ['Percent', 'Sb_UiData__c', 'Ratio__c', '12.5'], ['Money', 'Sb_UiData__c', 'Money__c', '1234.5'],
  ['Amount', 'Sb_UiData__c', 'Amount__c', '1234.5'], ['Whole', 'Sb_UiData__c', 'Whole__c', '1234'], ['Yes', 'Contact', 'DoNotCall', 'true'],
];
for (const [n, object, field, value] of fields)
  for (const [to, target, targetField] of [['text', 'Contact', 'Description'], ['int', 'Account', 'NumberOfEmployees'], ['day', 'Contact', 'Birthdate']] as const)
    ask(183, `From${n}_${to}`, [rec('vFrom', object), rec('vRow', target), start('A'), assign('A', [item(`vRow.${targetField}`, ref(`vFrom.${field}`))])],
      { given: go(`'vFrom' => new ${object}(${field} = ${value}), 'vRow' => new ${target}()`, 'vRow'), nothing: go(`'vFrom' => new ${object}(), 'vRow' => new ${target}()`, 'vRow') });

for (const [type, value] of [['String', "'05:06'"], ['Number', '5'], ['Date', D10], ['DateTime', 'Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7)'], ['Boolean', 'true']] as const)
  for (const field of ['At__c', 'Memo__c', 'Mail__c', 'Web__c'])
    into(`${type}_${field.replace('__c', '')}`, type, type === 'Number' ? { scale: 2 } : {}, 'Sb_UiData__c', field, { given: value, nothing: 'null' });

for (const [n, type, expression] of [['Num', 'Number', '12.5'], ['Cur', 'Currency', '12.5'], ['Day', 'Date', 'DATE(2026, 3, 10)'], ['Moment', 'DateTime', 'DATETIMEVALUE("2026-03-10 05:06:07")'], ['Yes', 'Boolean', 'TRUE']] as const)
  for (const [to, object, field] of [['text', 'Contact', 'Description'], ['int', 'Account', 'NumberOfEmployees']] as const)
    ask(183, `Formula${n}_${to}`, [formula('Fx', type, expression), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('Fx'))])], { run: go(`'vRow' => new ${object}()`, 'vRow') });
for (const [n, value] of [['num', { numberValue: '12.50' }], ['whole', { numberValue: '1234567.0' }], ['day', { dateValue: '2026-03-10' }], ['moment', { dateTimeValue: '2026-03-10T05:06:07.000Z' }], ['yes', { booleanValue: true }]] as const)
  for (const [to, object, field] of [['text', 'Contact', 'Description'], ['int', 'Account', 'NumberOfEmployees']] as const)
    ask(183, `Literal_${n}_${to}`, [rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, value)])], { run: go(`'vRow' => new ${object}()`, 'vRow') });

const read = "for (Account a : [SELECT Description, NumberOfEmployees FROM Account WHERE Name = 'hq183']) Hq_T.say(a.Description + ' / ' + a.NumberOfEmployees);";
for (const [type, value] of [['Number', '12.5'], ['Currency', '12.5'], ['Date', D10], ['DateTime', 'Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7)'], ['Boolean', 'true']] as const)
  for (const field of ['Description', 'NumberOfEmployees']) {
    const more = type === 'Number' || type === 'Currency' ? { scale: 2 } : {};
    ask(183, `Create_${type}_${field.slice(0, 4)}`, [v('vIn', type, more), start('Do'), { recordCreates: [{ name: 'Do', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq183' }, { field, value: ref('vIn') }] }] }],
      { run: go(`'vIn' => ${value}`, '', '', read) });
    ask(183, `Update_${type}_${field.slice(0, 4)}`, [v('vIn', type, more), start('Do'), { recordUpdates: [{ name: 'Do', object: 'Account', filterLogic: 'and', filters: [{ field: 'Name', operator: 'EqualTo', value: 'hq183' }], inputAssignments: [{ field, value: ref('vIn') }] }] }],
      { run: go(`'vIn' => ${value}`, '', "insert new Account(Name = 'hq183');", read) });
  }

for (const [type, value] of [['String', "'z'"], ['Number', '12.5'], ['Currency', '12.5'], ['Date', D10], ['DateTime', 'Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7)'], ['Boolean', 'true']] as const)
  ask(183, `Append_${type}`, [v('vIn', type, type === 'Number' || type === 'Currency' ? { scale: 2 } : {}), rec('vRow', 'Contact'), start('A'), assign('A', [item('vRow.Description', ref('vIn'), 'Add')])],
    { onto: go(`'vIn' => ${value}, 'vRow' => new Contact(Description = 'a')`, 'vRow'), empty: go(`'vIn' => ${value}, 'vRow' => new Contact()`, 'vRow') });

const sourced = ['0', '1234.50', '1234.00', '0.0005', '1234.5678', '-0.004', '-1234567.125', '0.0015', '0.0025', '1.0005', '-2.0025', '0.00050001'];
for (const [n, object, field] of [['Revenue', 'Account', 'AnnualRevenue'], ['Money', 'Sb_UiData__c', 'Money__c'], ['Amount', 'Sb_UiData__c', 'Amount__c'], ['Percent', 'Sb_UiData__c', 'Ratio__c'], ['Whole', 'Sb_UiData__c', 'Whole__c']] as const)
  ask(183, `Digits_${n}`, [rec('vFrom', object), rec('vRow', 'Contact'), start('A'), assign('A', [item('vRow.Description', ref(`vFrom.${field}`))])],
    Object.fromEntries(sourced.map((value, i) => [`r${i}`, go(`'vFrom' => new ${object}(${field} = ${value}), 'vRow' => new Contact()`, 'vRow')])));
for (const [n, field] of [['Money', 'Money__c'], ['Amount', 'Amount__c']] as const)
  ask(183, `Queried_${n}`, [{ start: { connector: 'Get' } }, { recordLookups: [{ name: 'Get', object: 'Sb_UiData__c', filterLogic: 'and', filters: [{ field: 'Id', operator: 'IsNull', value: false }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'A' }] }, rec('vRow', 'Contact'), assign('A', [item('vRow.Description', ref(`Get.${field}`))])],
    { zeros: go(`'vRow' => new Contact()`, 'vRow', `insert new Sb_UiData__c(${field} = 1234);`), half: go(`'vRow' => new Contact()`, 'vRow', `insert new Sb_UiData__c(${field} = 1234.5);`) });
for (const type of ['Number', 'Currency'])
  into(`${type.slice(0, 3)}Text_none`, type, {}, 'Contact', 'Description', nothingBut(['0', '12.50', '12.00', '0.0005', '1234567.891', '-2.5']));
