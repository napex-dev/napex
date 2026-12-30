// $CustomMetadata (#188), $User, $Profile, $Permission and $Organization (#187).
import { ask, cond, formula, ref, set, template, test } from '../ask.ts';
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
