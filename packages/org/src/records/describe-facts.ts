// What a describe says of an object and of a field, which the schema does not state outright (cases describe/*).

import { NotImplementedError, defaultByteLength, type ChildRelationship, type DescribeFacts, type FieldDescribe, type RecordType, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';

const DISPLAY_BY_TYPE: Record<string, string> = { int: 'INTEGER', double: 'DOUBLE', long: 'LONG', string: 'STRING', boolean: 'BOOLEAN', id: 'ID', reference: 'REFERENCE', picklist: 'PICKLIST', multipicklist: 'MULTIPICKLIST', currency: 'CURRENCY', percent: 'PERCENT', date: 'DATE', datetime: 'DATETIME', time: 'TIME', textarea: 'TEXTAREA', phone: 'PHONE', email: 'EMAIL', url: 'URL', base64: 'BASE64', combobox: 'COMBOBOX', address: 'ADDRESS', anytype: 'ANYTYPE', location: 'LOCATION', encryptedstring: 'ENCRYPTEDSTRING', json: 'JSON' };

const SOAP_BY_TYPE: Record<string, string> = { string: 'STRING', textarea: 'STRING', phone: 'STRING', url: 'STRING', email: 'STRING', picklist: 'STRING', id: 'ID', reference: 'ID', boolean: 'BOOLEAN', datetime: 'DATETIME', date: 'DATE', int: 'INTEGER', double: 'DOUBLE', currency: 'DOUBLE', percent: 'DOUBLE', combobox: 'STRING', encryptedstring: 'STRING', multipicklist: 'STRING', base64: 'BASE64BINARY', long: 'LONG', time: 'TIME', json: 'JSON', location: 'LOCATION', address: 'ADDRESS', anytype: 'ANYTYPE' };
const SOAP_BY_COMPLEX_FIELD: Record<string, string> = { ChangeEventHeader: 'CHANGE_EVENT_HEADER', SourceEvent: 'ANYTYPE', OperationDetails: 'ANYTYPE', Fields: 'STRING_LIST', RecordTypesSupported: 'RECORD_TYPES_SUPPORTED', ReferenceTo: 'RELATIONSHIP_REFERENCE_TO', JunctionIdListNames: 'JUNCTION_ID_LIST_NAMES', FieldsDisplayed: 'SEARCH_LAYOUT_FIELDS_DISPLAYED', ButtonsDisplayed: 'SEARCH_LAYOUT_BUTTONS_DISPLAYED' };
const isComplex = (f: FieldDescribe) => f.type.toLowerCase() === 'complexvalue';
function typeName(f: FieldDescribe, byType: Record<string, string>, complex: string | undefined): string | undefined {
  if (isComplex(f)) return f.hidden ? undefined : complex;
  return byType[f.type.toLowerCase()];
}
export const displayTypeName = (f: FieldDescribe): string | undefined => typeName(f, DISPLAY_BY_TYPE, 'COMPLEXVALUE');
export const soapTypeName = (f: FieldDescribe): string | undefined => typeName(f, SOAP_BY_TYPE, SOAP_BY_COMPLEX_FIELD[f.name]);

const NOT_FILTERABLE = new Set(['textarea', 'base64', 'encryptedstring']);
const NOT_SORTABLE = new Set(['textarea', 'address', 'base64', 'encryptedstring', 'multipicklist', 'location', 'complexvalue', 'anytype']);
const NOT_GROUPABLE = new Set(['textarea', 'address', 'base64', 'encryptedstring', 'multipicklist', 'location', 'complexvalue', 'anytype', 'double', 'currency', 'percent', 'datetime']);

const allowedType = (f: FieldDescribe, not: ReadonlySet<string>): boolean => {
  const type = f.type.toLowerCase();
  return !not.has(type) || (type === 'textarea' && f.length !== undefined && f.length <= 255);
};
export const filterableType = (f: FieldDescribe): boolean => allowedType(f, NOT_FILTERABLE);
export const sortableType = (f: FieldDescribe): boolean => allowedType(f, NOT_SORTABLE);
export const groupableType = (f: FieldDescribe): boolean => !f.autoNumber && allowedType(f, NOT_GROUPABLE);

export const isCustomField = (f: FieldDescribe): boolean => !!f.custom || /__[a-z]+$/i.test(f.name);
export const isCalculatedField = (f: FieldDescribe): boolean => !!f.calculated || f.formula !== undefined;
export const isDbRequired = (f: FieldDescribe): boolean => !!f.createable && !f.nillable && !f.defaultedOnCreate && !f.nameField;


export const byteLength = (f: FieldDescribe): number => f.byteLength ?? defaultByteLength(f);

const FLAG_LETTERS = { filterable: 'f', sortable: 's', groupable: 'g', aggregatable: 'a', searchPrefilterable: 'p', queryByDistance: 'q' } as const;
const NOT_AGGREGATABLE = new Set(['textarea', 'base64', 'encryptedstring', 'address', 'location', 'boolean', 'multipicklist', 'time', 'complexvalue', 'anytype']);

const BY_TYPE: Record<keyof typeof FLAG_LETTERS, (object: string, f: FieldDescribe) => boolean> = {
  filterable: (_, f) => filterableType(f) && f.type.toLowerCase() !== 'location',
  sortable: (_, f) => sortableType(f),
  groupable: (_, f) => groupableType(f) && f.type.toLowerCase() !== 'time' && !(isCalculatedField(f) && f.type.toLowerCase() === 'string'),
  aggregatable: (object, f) => !/__mdt$/i.test(object) && allowedType(f, NOT_AGGREGATABLE),
  searchPrefilterable: () => false,
  queryByDistance: () => false,
};

export function describesAs(object: string, f: FieldDescribe, what: keyof typeof FLAG_LETTERS): boolean {
  if (f.describeFlags !== undefined) return f.describeFlags.includes(FLAG_LETTERS[what]);
  return !/__e$/i.test(object) && BY_TYPE[what](object, f);
}

export function relationshipOrder(d: SObjectDescribe | undefined, f: FieldDescribe, loc: SourceLoc): number | null {
  if (f.describeFlags !== undefined) return f.relationshipOrder ?? null;
  if (f.type !== 'reference' || !f.cascadeDelete || f.cascadeUndescribed) return null;
  if ((d?.fields ?? []).filter((x) => x.type === 'reference' && x.cascadeDelete).length > 1) throw new NotImplementedError(`the relationship order of ${d!.name}.${f.name}, an object with two master-detail fields`, loc);
  return 0;
}

const MERGEABLE = new Set(['Account', 'Contact', 'Lead', 'Case']);
const APEX_REFUSES = new Set(['RecordType.isCreateable', 'RecordType.isUpdateable']);

const APEX_WRITE = { isCreateable: ['create', 'createable'], isUpdateable: ['edit', 'updateable'], isDeletable: ['delete', 'deletable'] } as const;
export function isWritableObject(d: SObjectDescribe, getter: keyof typeof APEX_WRITE): boolean {
  const [op, stated] = APEX_WRITE[getter];
  if (d.describeFacts) return d.describeFacts.writes.includes(op);
  return !APEX_REFUSES.has(`${d.name}.${getter}`) && !!d[stated];
}
const stated = (d: SObjectDescribe, flag: string, otherwise: () => boolean): boolean => (d.describeFacts ? d.describeFacts.flags.includes(flag) : otherwise());
export const isInterfaceObject = (d: SObjectDescribe): boolean => stated(d, 'isInterface', () => false);
export const isQueryableObject = (d: SObjectDescribe): boolean => stated(d, 'queryable', () => !!d.queryable);
export const isCustomObject = (d: SObjectDescribe): boolean => !/__share$/i.test(d.name) && (!!d.custom || /__c$/i.test(d.name));
export const isMergeable = (d: SObjectDescribe): boolean => stated(d, 'mergeable', () => MERGEABLE.has(d.name));
export const isUndeletable = (d: SObjectDescribe): boolean => (d.describeFacts ? d.describeFacts.writes.includes('delete') && d.describeFacts.flags.includes('undeletable') : !!d.deletable && !/Share$/.test(d.name));

const ENTITY_LOOKUP = /^(EntityDefinition|FieldDefinition)$/;

export function describedAs(object: SObjectDescribe, f: FieldDescribe): FieldDescribe {
  if (!/__mdt$/i.test(object.name) || !/__c$/i.test(f.name) || !f.referenceTo?.some((target) => ENTITY_LOOKUP.test(target))) return f;
  const { referenceTo: _, relationshipName: __, namePointingUnrecorded: ___, ...field } = f;
  return { ...field, type: 'string', length: 255 };
}

export const hasNoRecordTypes = (name: string): boolean => /__(e|mdt)$/i.test(name);
export const isFeedEnabled = (d: SObjectDescribe, has: (name: string) => boolean): boolean => d.feedEnabled ?? stated(d, 'feedEnabled', () => !/__/.test(d.name) && has(`${d.name}Feed`));

export function isSearchable(d: SObjectDescribe, loc: SourceLoc): boolean {
  if (d.describeFacts) return d.describeFacts.flags.includes('searchable');
  if (d.partial && !d.searchable && !d.describedOnly) throw new NotImplementedError(`isSearchable() of ${d.name}, which the schema lacks`, loc, 'project-data');
  return !!d.searchable;
}

export const isRecordTypeAvailable = (rt: RecordType): boolean => !!rt.master || (!!rt.active && !rt.unassigned);

export const inDescribeOrder = (types: readonly RecordType[]): RecordType[] => [...types].sort((a, b) => Number(!!a.master) - Number(!!b.master) || Number(a.name > b.name) - Number(a.name < b.name));

const byCodePoint = (a: string, b: string): number => Number(a > b) - Number(a < b);

export const inChildOrder = (children: readonly ChildRelationship[]): ChildRelationship[] => [...children].sort((a, b) => byCodePoint(a.childSObject, b.childSObject) || byCodePoint(a.field, b.field));

const CUSTOM_FLAGS = ['compactLayoutable', 'layoutable', 'queryable', 'replicateable', 'retrieveable', 'triggerable', 'undeletable'];
const CUSTOM_URLS = [['compactLayouts', '/describe/compactLayouts'], ['rowTemplate', '/{ID}'], ['approvalLayouts', '/describe/approvalLayouts'], ['describe', '/describe'], ['quickActions', '/quickActions'], ['layouts', '/describe/layouts'], ['sobject', '']] as const;

const isPlainCustomObject = (d: SObjectDescribe): boolean => /^(?:(?!__).)+__c$/i.test(d.name) && !d.customSetting && !d.partial && !d.partialChildren && !d.feedEnabled;

export const isMruEnabled = (d: SObjectDescribe, loc: SourceLoc): boolean => describeFactsOf(d, loc).flags.includes('mruEnabled');

const HAS_A_PARENT_ENTITY = /(Share|History|Feed|ChangeEvent|Tag)$/i;

export function associatedText(d: SObjectDescribe, text: 'associateEntityType' | 'associateParentEntity' | 'implementedBy' | 'implementsInterfaces', loc: SourceLoc): string | undefined {
  if (d.describeFacts) return d.describeFacts[text];
  if (HAS_A_PARENT_ENTITY.test(d.name)) throw new NotImplementedError(`the ${text} of ${d.name}`, loc);
  return undefined;
}

export function describeFactsOf(d: SObjectDescribe, loc: SourceLoc): DescribeFacts {
  if (d.describeFacts) return d.describeFacts;
  if (!isPlainCustomObject(d)) throw new NotImplementedError(`JSON.serialize of the describe of ${d.name}`, loc);
  if (d.unrecordedSettings) throw new NotImplementedError(`JSON.serialize of the describe of ${d.name}, an object with reports enabled or in development`, loc);
  return {
    flags: [...CUSTOM_FLAGS, ...(d.searchable ? ['searchable', 'searchLayoutable'] : []), ...(d.tabbed ? ['mruEnabled'] : [])],
    writes: ['create', 'edit', 'delete'],
    urls: CUSTOM_URLS.map(([key, path]) => [key, `sobjects/${d.name}${path}`]),
  };
}

type SharingModels = Pick<SObjectDescribe, 'sharingModel' | 'externalSharingModel'>;

export const restrictsAccess = (model: string | undefined): boolean => model === 'Private' || model === 'Read';

export const externalModelOf = (d: SharingModels): string => d.externalSharingModel ?? (d.sharingModel === 'ControlledByParent' ? d.sharingModel : 'Private');

export const hasShareTable = (d: SharingModels): boolean => restrictsAccess(d.sharingModel) || restrictsAccess(d.sharingModel ? externalModelOf(d) : d.externalSharingModel);

export const isShareableCustom = (d: Pick<SObjectDescribe, 'name' | 'customSetting'>): boolean => /__c$/i.test(d.name) && !d.customSetting;
