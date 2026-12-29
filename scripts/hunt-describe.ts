import { writeFileSync } from 'node:fs';
import { LATEST_API_VERSION } from '@napex/apex-model';
import { openStandardSchema, platformMethods } from '@napex/schema';
import { hunt, scriptOf, type Question } from './runtime-hunt.ts';

const [folder, ...flags] = process.argv.slice(2);
if (!folder) throw new Error('usage: hunt-describe.ts <folder> [--set first|second] [--stored] [--only <pattern of keys>] [--keep <file>]');
const after = (flag: string): string | undefined => (flags.includes(flag) ? flags[flags.indexOf(flag) + 1] : undefined);

const set = after('--set') ?? 'first';
if (set !== 'first' && set !== 'second') throw new Error('--set is first or second');

const OBJECTS = {
  first: ['Account', 'Contact', 'Case', 'Opportunity', 'Lead', 'User', 'Task', 'Event', 'Campaign', 'CampaignMember', 'OpportunityLineItem', 'Product2', 'Pricebook2', 'PricebookEntry', 'Order', 'OrderItem', 'Contract', 'Asset', 'ContentVersion', 'ContentDocumentLink', 'Attachment', 'EmailMessage', 'Organization', 'Profile', 'PermissionSet', 'PermissionSetAssignment', 'Group', 'UserRole', 'RecordType', 'AsyncApexJob', 'CronTrigger', 'ApexClass', 'FeedItem', 'AccountShare', 'AccountHistory', 'Sb_Parent__c', 'Sb_Child__c', 'Sb_Formula__c', 'Sb_Entity__mdt', 'Sb_Event__e', 'Sb_Hier__c'],
  second: ['OpportunityContactRole', 'AccountContactRole', 'CaseContactRole', 'CaseComment', 'ContentDocument', 'Note', 'Document', 'Folder', 'EmailTemplate', 'GroupMember', 'Solution', 'Idea', 'Individual', 'AccountContactRelation', 'ContactHistory', 'OpportunityFieldHistory', 'LeadShare', 'Holiday', 'BusinessHours', 'Period', 'ApexTrigger', 'ApexPage', 'StaticResource', 'CustomPermission', 'SetupEntityAccess', 'ObjectPermissions', 'FieldPermissions', 'UserRecordAccess', 'ProcessInstance', 'ProcessInstanceWorkitem', 'TopicAssignment', 'CollaborationGroup', 'ListView', 'EntityDefinition', 'FieldDefinition', 'LoginHistory', 'WorkOrder', 'Sb_Order__c', 'Sb_Pick__c', 'Sb_Private__c', 'Sb_Setting__mdt', 'Sb_Imm__e', 'Sb_RollTop__c'],
}[set];

const half = set === 'first' ? 0 : 1;
const EVERY_OBJECT = openStandardSchema(LATEST_API_VERSION.toFixed(1)).sobjectNames().sort().filter((_, i) => i % 2 === half);

const declared = platformMethods(LATEST_API_VERSION.toFixed(1));
const gettersOf = (type: string): string[] =>
  Object.entries(declared[`schema.${type}`] ?? {})
    .filter(([, forms]) => forms.instance?.some((args) => args.length === 0))
    .map(([name]) => name)
    .filter((name) => !['hashcode', 'tostring'].includes(name))
    .sort();

const chunked = (list: string): string => `String all = String.join(${list}, ';'); for (Integer i = 0; i < all.length(); i += 900) { System.debug(all.mid(i, 900)); }`;
const value = (call: string, name: string): string =>
  `try { String v = String.valueOf((Object) ${call}); if (v != 'false' && v != 'null' && v != '0') { out.add(${name} + (v == 'true' ? '' : '=' + v)); } } catch (Exception e) { out.add(${name} + '!' + e.getTypeName()); }`;
const describeOf = (object: string): string => `Schema.getGlobalDescribe().get('${object}').getDescribe()`;
const eachField = (object: string, body: string): string =>
  `Map<String, Schema.SObjectField> m = ${describeOf(object)}.fields.getMap(); List<String> names = new List<String>(m.keySet()); names.sort(); List<String> out = new List<String>(); for (String n : names) { Schema.DescribeFieldResult d = m.get(n).getDescribe(); ${body} } ${chunked('out')}`;

const OWN_QUESTION = new Set(['getpicklistvalues', 'getdefaultvalue']);
const fieldValues: Question[] = OBJECTS.flatMap((object) =>
  gettersOf('describefieldresult')
    .filter((method) => !OWN_QUESTION.has(method))
    .map((method) => ({ key: `field ${object} ${method}`, code: eachField(object, value(`d.${method}()`, 'n')) })),
);

const fieldLists: Question[] = OBJECTS.flatMap((object) => [
  { key: `names ${object}`, code: `List<String> out = new List<String>(${describeOf(object)}.fields.getMap().keySet()); out.sort(); ${chunked('out')}` },
  { key: `order ${object}`, code: `List<String> out = new List<String>(${describeOf(object)}.fields.getMap().keySet()); ${chunked('out')}` },
  { key: `picklists ${object}`, code: eachField(object, `List<Schema.PicklistEntry> entries = d.getPicklistValues(); if (!entries.isEmpty()) { List<String> values = new List<String>(); for (Schema.PicklistEntry p : entries) { values.add(p.getValue() + '~' + p.getLabel() + (p.isActive() ? '' : '~inactive') + (p.isDefaultValue() ? '~default' : '')); } out.add(n + ':' + String.join(values, '|')); }`) },
  { key: `defaults ${object}`, code: eachField(object, `Object v = d.getDefaultValue(); if (v != null && v != false) { out.add(n + '=' + String.valueOf(v)); }`) },
  { key: `children ${object}`, code: `List<String> out = new List<String>(); for (Schema.ChildRelationship c : ${describeOf(object)}.getChildRelationships()) { out.add(c.getChildSObject() + '.' + c.getField() + ':' + c.getRelationshipName() + (c.isCascadeDelete() ? ' cascade' : '') + (c.isRestrictedDelete() ? ' restricted' : '') + (c.isDeprecatedAndHidden() ? ' hidden' : '')); } ${chunked('out')}` },
  { key: `junctions ${object}`, code: `List<String> out = new List<String>(); for (Schema.ChildRelationship c : ${describeOf(object)}.getChildRelationships()) { if (!c.getJunctionIdListNames().isEmpty() || !c.getJunctionReferenceTo().isEmpty()) { out.add(c.getChildSObject() + '.' + c.getField() + ':' + c.getJunctionIdListNames() + c.getJunctionReferenceTo()); } } ${chunked('out')}` },
  { key: `recordtypes ${object}`, code: `List<String> out = new List<String>(); for (Schema.RecordTypeInfo r : ${describeOf(object)}.getRecordTypeInfos()) { out.add(r.getName() + '|' + r.getDeveloperName() + '|' + r.isActive() + r.isAvailable() + r.isDefaultRecordTypeMapping() + r.isMaster() + (r.getRecordTypeId() != null)); } ${chunked('out')}` },
  { key: `recordtypemaps ${object}`, code: `Schema.DescribeSObjectResult d = ${describeOf(object)}; List<String> a = new List<String>(d.getRecordTypeInfosByName().keySet()); a.sort(); System.debug(a); List<String> b = new List<String>(d.getRecordTypeInfosByDeveloperName().keySet()); b.sort(); System.debug(b); System.debug(d.getRecordTypeInfosById().size());` },
  { key: `fieldsets ${object}`, code: `Map<String, Schema.FieldSet> m = ${describeOf(object)}.fieldSets.getMap(); List<String> keys = new List<String>(m.keySet()); keys.sort(); for (String k : keys) { Schema.FieldSet s = m.get(k); System.debug(k + '|' + s.getName() + '|' + s.getLabel() + '|' + s.getDescription() + '|' + s.getNameSpace() + '|' + s.getSObjectType()); for (Schema.FieldSetMember f : s.getFields()) { System.debug(f.getFieldPath() + '|' + f.getLabel() + '|' + f.getType() + '|' + f.getRequired() + f.getDBRequired() + '|' + f.getSObjectField()); } }` },
]);

const OBJECT_OWN = new Set(['getchildrelationships', 'getfields', 'getfieldsets', 'getrecordtypeinfos', 'getrecordtypeinfosbydevelopername', 'getrecordtypeinfosbyid', 'getrecordtypeinfosbyname']);
const groups = Array.from({ length: Math.ceil(EVERY_OBJECT.length / 25) }, (_, i) => EVERY_OBJECT.slice(i * 25, i * 25 + 25));
const objectValues: Question[] = groups.flatMap((group, i) =>
  gettersOf('describesobjectresult')
    .filter((method) => !OBJECT_OWN.has(method))
    .map((method) => ({
      key: `object ${i} ${method}`,
      code: `Map<String, Schema.SObjectType> g = Schema.getGlobalDescribe(); List<String> out = new List<String>(); for (String n : new List<String>{ ${group.map((name) => `'${name}'`).join(', ')} }) { if (!g.containsKey(n)) { out.add(n + '!none'); continue; } ${value(`g.get(n).getDescribe().${method}()`, 'n')} } ${chunked('out')}`,
    })),
);

const S = {
  first: { object: 'Account', field: 'Name', picklist: 'Industry', reference: 'OwnerId', other: 'Contact', fieldSet: 'Sb_Parent__c', unknown: 'Nope__c' },
  second: { object: 'Sb_Order__c', field: 'Name', picklist: 'CurrencyIsoCode', reference: 'CreatedById', other: 'Case', fieldSet: 'Opportunity', unknown: 'Nothing' },
}[set];

const { object: O, field: F, reference: R, other: P } = S;
const PICK = set === 'first' ? 'Account.Industry' : 'Case.Status';
const describe = `${O}.SObjectType.getDescribe()`;
const field = `${O}.${F}.getDescribe()`;
const entry = `${PICK}.getDescribe().getPicklistValues()[0]`;
const child = `${P}.SObjectType.getDescribe()`;

const texts: Record<string, string> = {
  describe,
  field,
  reference: `${O}.${R}.getDescribe()`,
  entry,
  entries: `${PICK}.getDescribe().getPicklistValues()`,
  child: `${child}.getChildRelationships()[0]`,
  recordType: `${describe}.getRecordTypeInfos()[0]`,
  token: `${O}.SObjectType`,
  fieldToken: `${O}.${F}`,
  fieldsOfType: `${O}.SObjectType.getDescribe().fields`,
  fieldMap: `new List<Object>{ ${describe}.fields.getMap().get('${F}') }`,
  fieldSets: `${describe}.fieldSets`,
  describes: `new List<Object>{ ${describe}, ${field} }`,
  options: `Schema.SObjectDescribeOptions.DEFERRED`,
  soap: `${field}.getSoapType()`,
  display: `${field}.getType()`,
  lookup: `${O}.${R}.getDescribe().getFilteredLookupInfo()`,
  sfields: `SObjectType.${O}.fields.${F}`,
  sobjectType: `SObjectType.${O}`,
};
const printed: Question[] = Object.entries(texts).flatMap(([name, expression]) => [
  { key: `print debug ${name}`, code: `System.debug(${expression});` },
  { key: `print valueOf ${name}`, code: `System.debug(String.valueOf(${expression}));` },
  { key: `print concat ${name}`, code: `System.debug('' + ${expression});` },
  { key: `print toString ${name}`, code: `Object o = ${expression}; System.debug(o.toString());` },
]);

const ENUMS = ['Schema.DisplayType', 'Schema.SoapType', 'Schema.SObjectDescribeOptions', 'Schema.FieldDescribeOptions', 'DisplayType', 'SoapType'];
const enums: Question[] = ENUMS.flatMap((type) => [
  { key: `enum values ${type}`, code: `List<String> out = new List<String>(); for (${type} v : ${type}.values()) { out.add(v.name() + '=' + v.ordinal()); } ${chunked('out')}` },
  { key: `enum valueOf ${type}`, code: `System.debug(${type}.valueOf(set_));` },
]).map((q) => ({ ...q, code: q.code.replace('set_', set === 'first' ? "'nope'" : "'id'") }));
const SOAP_NAMES = set === 'first' ? ['STRING', 'DECIMAL', 'Address', 'ID', 'ANYTYPE'] : ['BOOLEAN', 'INT', 'BASE64BINARY', 'DOUBLE', 'TIME'];
const soapValues: Question[] = SOAP_NAMES.map((name) => ({ key: `enum soap ${name}`, code: `Schema.SoapType v = Schema.SoapType.valueOf('${name}'); System.debug(v.name() + ' ' + v.ordinal() + ' ' + (v == Schema.SoapType.${name}));` }));

const calls: Record<string, string> = {
  'null names': `Schema.describeSObjects(null);`,
  'empty names': `System.debug(Schema.describeSObjects(new List<String>()).size());`,
  'unknown name': `Schema.describeSObjects(new List<String>{ '${S.unknown}' });`,
  'unknown custom name': `Schema.describeSObjects(new List<String>{ '${S.unknown}__c' });`,
  'null name': `Schema.describeSObjects(new List<String>{ null });`,
  'empty name': `Schema.describeSObjects(new List<String>{ '' });`,
  'spaced name': `System.debug(Schema.describeSObjects(new List<String>{ ' ${O} ' })[0].getName());`,
  'cased name': `System.debug(Schema.describeSObjects(new List<String>{ '${O.toUpperCase()}', '${P.toLowerCase()}' }));`,
  'twice': `System.debug(Schema.describeSObjects(new List<String>{ '${O}', '${O}' }).size());`,
  'mixed unknown': `Schema.describeSObjects(new List<String>{ '${O}', '${S.unknown}' });`,
  'global get cased': `System.debug(Schema.getGlobalDescribe().get('${O.toUpperCase()}'));`,
  'global containsKey': `System.debug(Schema.getGlobalDescribe().containsKey('${P.toUpperCase()}'));`,
  'global get unknown': `System.debug(Schema.getGlobalDescribe().get('${S.unknown}'));`,
  'global get null': `System.debug(Schema.getGlobalDescribe().get(null));`,
  'global key case': `for (String k : Schema.getGlobalDescribe().keySet()) { if (k.equalsIgnoreCase('${O}')) { System.debug(k); } }`,
  'global token name': `System.debug(Schema.getGlobalDescribe().get('${O.toLowerCase()}').getDescribe().getName());`,
  'fields get cased': `System.debug(${describe}.fields.getMap().get('${F.toUpperCase()}'));`,
  'fields get unknown': `System.debug(${describe}.fields.getMap().get('${S.unknown}'));`,
  'fields get null': `System.debug(${describe}.fields.getMap().get(null));`,
  'token equals name': `System.debug(${O}.SObjectType == ${P}.SObjectType); System.debug(${O}.SObjectType == ${describe}.getSObjectType());`,
  'field equals': `System.debug(${O}.${F} == ${field}.getSObjectField()); System.debug(${field}.equals(${field})); System.debug(${field}.hashCode() == ${field}.hashCode()); System.debug(${field} == ${field});`,
  'describe equals': `System.debug(${describe}.equals(${describe})); System.debug(${describe} == ${describe}); System.debug(${describe}.equals(null)); System.debug(${describe}.hashCode() == ${describe}.hashCode());`,
  'entry equals': `System.debug(${entry}.equals(${entry})); System.debug(${entry} == ${entry}); System.debug(${entry}.hashCode() == ${entry}.hashCode());`,
  'child equals': `System.debug(${child}.getChildRelationships()[0] == ${child}.getChildRelationships()[0]); System.debug(${child}.getChildRelationships()[0].equals(${child}.getChildRelationships()[1]));`,
  'recordtype equals': `System.debug(${describe}.getRecordTypeInfos()[0] == ${describe}.getRecordTypeInfos()[0]);`,
  'describe in set': `Set<Object> s = new Set<Object>{ ${describe}, ${describe}, ${field}, ${field} }; System.debug(s.size());`,
  'describe option null': `System.debug(${O}.SObjectType.getDescribe(null).getName());`,
  'field option null': `System.debug(${O}.${F}.getDescribe(null).getName());`,
  'describe full': `System.debug(${O}.SObjectType.getDescribe(SObjectDescribeOptions.FULL).getSObjectDescribeOption());`,
  'describe deferred': `System.debug(${O}.SObjectType.getDescribe(SObjectDescribeOptions.DEFERRED).getSObjectDescribeOption());`,
  'describe default': `System.debug(${describe}.getSObjectDescribeOption()); System.debug(${O}.SObjectType.getDescribe(SObjectDescribeOptions.DEFAULT).getSObjectDescribeOption());`,
  'describe static option': `System.debug(SObjectType.${O}.getSObjectDescribeOption());`,
  'json describe token': `System.debug(JSON.serialize(${O}.SObjectType));`,
  'json field': `System.debug(JSON.serialize(${field}));`,
  'json entry': `System.debug(JSON.serialize(${entry}));`,
  'json entries': `System.debug(JSON.serialize(${PICK}.getDescribe().getPicklistValues()));`,
  'json child': `System.debug(JSON.serialize(${child}.getChildRelationships()[0]));`,
  'json recordtype': `System.debug(JSON.serialize(${describe}.getRecordTypeInfos()[0]));`,
  'json soap': `System.debug(JSON.serialize(${field}.getSoapType()));`,
  'newSObject': `System.debug(${O}.SObjectType.newSObject()); System.debug(${O}.SObjectType.newSObject(null));`,
  'field sets unknown': `System.debug(${S.fieldSet}.SObjectType.getDescribe().fieldSets.getMap().get('${S.unknown}'));`,
  'tabs': `System.debug(Schema.describeTabs().size() > 0);`,
  'categories': `System.debug(Schema.describeDataCategoryGroups(new List<String>{ 'KnowledgeArticleVersion' }).size());`,
};
const single: Question[] = Object.entries(calls).map(([key, code]) => ({ key: `call ${key}`, code }));

const properties: Question[] = [
  ...gettersOf('describesobjectresult').map((m) => [m, describe] as const),
  ...gettersOf('describefieldresult').map((m) => [m, field] as const),
  ...gettersOf('picklistentry').map((m) => [m, entry] as const),
  ...gettersOf('childrelationship').map((m) => [m, `${child}.getChildRelationships()[0]`] as const),
  ...gettersOf('recordtypeinfo').map((m) => [m, `${describe}.getRecordTypeInfos()[0]`] as const),
].map(([method, receiver], i) => {
  const name = method.replace(/^(get|is)/, '');
  return { key: `property ${i} ${method}`, code: `System.debug(${receiver}.${name});` };
});

const questions = [...fieldValues, ...fieldLists, ...objectValues, ...printed, ...enums, ...soapValues, ...single, ...properties].filter((q) => !flags.includes('--only') || new RegExp(after('--only')!).test(q.key));
await hunt(folder, questions, { stored: flags.includes('--stored'), most: 15 });
const keep = after('--keep');
if (keep) writeFileSync(keep, scriptOf(questions, '// describe: what Apex learns from a describe\n'));
