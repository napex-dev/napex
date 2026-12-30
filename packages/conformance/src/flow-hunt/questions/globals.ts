// $CustomMetadata (#188), $User, $Profile, $Permission and $Organization (#187).
import { ask, assign, cond, formula, item, on, rec, ref, set, start, template, test, v } from '../ask.ts';
import { go, clean } from '../fixtures.ts';

const uses = (type: string, name: string): Record<string, object[]> => ({
  value: set(type, ref(name), type === 'Number' ? { scale: 4 } : {}),
  text: [template('T', `[{!${name}}]`), ...set('String', ref('T'))],
  formula: [formula('Fx', type, `{!${name}}`), ...set(type, ref('Fx'), type === 'Number' ? { scale: 4 } : {})],
  formulaBlank: [formula('Fx', 'Boolean', `ISBLANK({!${name}})`), ...set('Boolean', ref('Fx'))],
  isNull: test([cond(name, 'IsNull', true)]),
  equals: test([cond(name, 'EqualTo', type === 'Boolean' ? true : type === 'Number' ? 42 : 'first')]),
});
for (const [field, type] of [['Note__c', 'String'], ['Count__c', 'Number'], ['Flag__c', 'Boolean'], ['Ratio__c', 'Number']])
  for (const record of ['Alpha', 'Gamma_Empty'])
    for (const [use, parts] of Object.entries(uses(type!, `$CustomMetadata.Sb_Setting__mdt.${record}.${field}`))) ask(188, `${record.slice(0, 5)}_${clean(field!.replace('__c', ''))}_${use}`, parts, { read: go() });
for (const [n, name] of [['no_record', '$CustomMetadata.Sb_Setting__mdt.Nope.Note__c'], ['no_field', '$CustomMetadata.Sb_Setting__mdt.Alpha.Nope__c'], ['label', '$CustomMetadata.Sb_Setting__mdt.Alpha.MasterLabel'], ['devname', '$CustomMetadata.Sb_Setting__mdt.Alpha.DeveloperName'], ['lower', '$custommetadata.sb_setting__mdt.alpha.note__c']])
  ask(188, n!, set('String', ref(name!)), { read: go() });
for (const [name, type] of [['$User.FirstName', 'String'], ['$User.IsActive', 'Boolean'], ['$User.Title', 'String'], ['$Profile.Name', 'String'], ['$Permission.Sb_Perm', 'Boolean'], ['$Organization.Name', 'String'], ['$Organization.Country', 'String']])
  for (const [use, parts] of Object.entries(uses(type!, name!))) ask(187, `${clean(name!)}_${use}`, parts, {
    me: go(),
    other: `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User'].Id, TimeZoneSidKey = 'America/Los_Angeles', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US'); System.runAs(u) { ${go()} }`,
  });

const asOther = (code: string, profile = 'Standard User') => `User u = new User(LastName = 'hq', Alias = 'hq', Email = 'hq@example.com', Username = 'hq' + Crypto.getRandomLong() + '@example.com.hq', ProfileId = [SELECT Id FROM Profile WHERE Name = '${profile}'].Id, TimeZoneSidKey = 'America/Los_Angeles', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US'); System.runAs(u) { ${code} }`;
const users = (code: string) => ({ me: code, other: asOther(code), readOnly: asOther(code, 'Minimum Access - Salesforce') });
const who = (x: string) => `(${x} == UserInfo.getUserId() ? 'running user' : String.valueOf(${x}))`;
const toVariable = `Flow.Interview iv = Hq_T.go(F, new Map<String, Object>(), ''); String got = (String) iv.getVariableValue('vOut'); Hq_T.say(got == null ? 'null' : ${who('got')} + ' ' + got.length());`;
ask(187, 'UserId_value', set('String', ref('$User.Id')), users(toVariable));
ask(187, 'UserId_text', [template('T', '[{!$User.Id}]'), ...set('String', ref('T'))], users("Flow.Interview iv = Hq_T.go(F, new Map<String, Object>(), ''); Hq_T.say(((String) iv.getVariableValue('vOut')).replace(UserInfo.getUserId(), 'ME'));"));
ask(187, 'UserId_record_variable', [rec('vRow', 'Account'), start('A'), assign('A', [item('vRow.OwnerId', ref('$User.Id')), item('vRow.Name', 'hq made'), item('vRow.Description', ref('$User.Id'))], 'C'), { recordCreates: [{ name: 'C', inputReference: 'vRow' }] }], users(`Hq_T.go(F, new Map<String, Object>(), ''); Account a = [SELECT OwnerId, Description FROM Account WHERE Name = 'hq made']; Hq_T.say(${who('a.OwnerId')} + ' ' + ${who('a.Description')});`));
ask(187, 'UserId_created_field', [start('C'), { recordCreates: [{ name: 'C', object: 'Account', inputAssignments: [{ field: 'Name', value: 'hq made' }, { field: 'OwnerId', value: ref('$User.Id') }, { field: 'Description', value: ref('$User.Id') }] }] }], users(`Hq_T.go(F, new Map<String, Object>(), ''); Account a = [SELECT OwnerId, Description FROM Account WHERE Name = 'hq made']; Hq_T.say(${who('a.OwnerId')} + ' ' + ${who('a.Description')});`));
const inSave = (name: string) => users(`insert new List<Contact>{new Contact(LastName = 'a', Title = '${name}'), new Contact(LastName = 'b', Title = '${name}')}; for (Contact k : [SELECT Department, Description FROM Contact WHERE Title = '${name}' ORDER BY LastName]) Hq_T.say(${who('k.Department')} + ' ' + k.Description);`);
ask(187, 'UserId_record_field', [on('Contact', 'RecordBeforeSave', ['Title', 'Hq_187_UserId_record_field'], 'A'), assign('A', [item('$Record.Department', ref('$User.Id')), item('$Record.Description', ref('$User.Id'))])], inSave('Hq_187_UserId_record_field'));
ask(187, 'UserId_found', [v('vOut', 'String', { value: 'none' }), start('G'), { recordLookups: [{ name: 'G', object: 'User', getFirstRecordOnly: true, storeOutputAutomatically: true, filterLogic: 'and', filters: [{ field: 'Id', operator: 'EqualTo', value: ref('$User.Id') }], connector: 'A' }] }, assign('A', [item('vOut', ref('G.LastName'))])], users(go()));
for (const [n, operator, value] of [['EqualTo', 'EqualTo', 'x'], ['IsNull', 'IsNull', true]] as const) ask(187, `UserId_condition_${n}`, test([cond('$User.Id', operator, value)]), users(go()));
for (const [n, expression] of [['admin', '{!$Profile.Name} = "System Administrator"'], ['standard', '{!$Profile.Name} = "Standard User"'], ['case', '{!$Profile.Name} = "system administrator"'], ['contains', 'CONTAINS({!$Profile.Name}, "Admin")'], ['not', '{!$Profile.Name} <> "Standard User"'], ['or', 'OR({!$Profile.Name} = "Standard User", {!$Profile.Name} = "Minimum Access - Salesforce")'], ['id', 'CASESAFEID({!$User.Id}) <> ""']])
  ask(187, `Profile_check_${n}`, [formula('Fx', 'Boolean', expression!), ...set('Boolean', ref('Fx'))], users(go()));
ask(187, 'Profile_check_record', [on('Contact', 'RecordBeforeSave', ['Title', 'Hq_187_Profile_check_record'], 'D'), formula('Fx', 'Boolean', '{!$Profile.Name} = "Standard User"'), { decisions: [{ name: 'D', defaultConnectorLabel: 'n', defaultConnector: 'No', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond('Fx', 'EqualTo', true)], connector: 'Yes' }] }] }, assign('Yes', [item('$Record.Description', 'standard')]), assign('No', [item('$Record.Description', 'not')])],
  users("insert new Contact(LastName = 'a', Title = 'Hq_187_Profile_check_record'); Hq_T.say([SELECT Description FROM Contact WHERE Title = 'Hq_187_Profile_check_record'].Description);"));
