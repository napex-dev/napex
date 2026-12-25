// What a describe says of an object and of a field, which the schema does not state outright (cases describe/*).

import { NotImplementedError, type FieldDescribe, type RecordType, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';

const DISPLAY_BY_TYPE: Record<string, string> = { int: 'INTEGER', double: 'DOUBLE', long: 'LONG', string: 'STRING', boolean: 'BOOLEAN', id: 'ID', reference: 'REFERENCE', picklist: 'PICKLIST', multipicklist: 'MULTIPICKLIST', currency: 'CURRENCY', percent: 'PERCENT', date: 'DATE', datetime: 'DATETIME', time: 'TIME', textarea: 'TEXTAREA', phone: 'PHONE', email: 'EMAIL', url: 'URL', base64: 'BASE64', combobox: 'COMBOBOX', address: 'ADDRESS', anytype: 'ANYTYPE', location: 'LOCATION', encryptedstring: 'ENCRYPTEDSTRING' };

const SOAP_BY_TYPE: Record<string, string> = { string: 'STRING', textarea: 'STRING', phone: 'STRING', url: 'STRING', email: 'STRING', picklist: 'STRING', id: 'ID', reference: 'ID', boolean: 'BOOLEAN', datetime: 'DATETIME', date: 'DATE', int: 'INTEGER', double: 'DOUBLE', currency: 'DOUBLE', percent: 'DOUBLE' };
export const displayTypeName = (f: FieldDescribe): string | undefined => DISPLAY_BY_TYPE[f.type.toLowerCase()];
export const soapTypeName = (f: FieldDescribe): string | undefined => SOAP_BY_TYPE[f.type.toLowerCase()];

const NOT_FILTERABLE = new Set(['textarea', 'base64', 'encryptedstring']);
const NOT_SORTABLE = new Set(['textarea', 'address', 'base64', 'encryptedstring', 'multipicklist', 'location', 'complexvalue', 'anytype']);
const NOT_GROUPABLE = new Set(['textarea', 'address', 'base64', 'encryptedstring', 'multipicklist', 'location', 'complexvalue', 'anytype', 'double', 'currency', 'percent', 'datetime']);

const allowedType = (f: FieldDescribe, not: ReadonlySet<string>): boolean => {
  const type = f.type.toLowerCase();
  return !not.has(type) || (type === 'textarea' && f.length !== undefined && f.length <= 255);
};
export const filterableType = (f: FieldDescribe): boolean => allowedType(f, NOT_FILTERABLE);
export const sortableType = (f: FieldDescribe): boolean => allowedType(f, NOT_SORTABLE);
export const groupableType = (f: FieldDescribe): boolean => allowedType(f, NOT_GROUPABLE);

export const isCustomField = (f: FieldDescribe): boolean => !!f.custom || /__[a-z]+$/i.test(f.name);
export const isCalculatedField = (f: FieldDescribe): boolean => !!f.calculated || f.formula !== undefined;
export const isDbRequired = (f: FieldDescribe): boolean => !!f.createable && !f.nillable && !f.defaultedOnCreate && !f.nameField;

export const fieldLength = (f: FieldDescribe): number => f.length ?? (/^(id|reference)$/i.test(f.type) ? 18 : /^multipicklist$/i.test(f.type) ? 4099 : /^picklist$/i.test(f.type) ? 255 : 0);

export function relationshipOrder(d: SObjectDescribe | undefined, f: FieldDescribe, loc: SourceLoc): number | null {
  if (f.type !== 'reference' || !f.cascadeDelete) return null;
  if ((d?.fields ?? []).filter((x) => x.type === 'reference' && x.cascadeDelete).length > 1) throw new NotImplementedError(`the relationship order of ${d!.name}.${f.name}, an object with two master-detail fields`, loc);
  return 0;
}

const MERGEABLE = new Set(['Account', 'Contact', 'Lead', 'Case']);
const APEX_REFUSES = new Set(['RecordType.isCreateable', 'RecordType.isUpdateable']);

export const apexRefuses = (d: SObjectDescribe, getter: string): boolean => APEX_REFUSES.has(`${d.name}.${getter}`);
export const isCustomObject = (d: SObjectDescribe): boolean => !!d.custom || /__c$/i.test(d.name);
export const isMergeable = (d: SObjectDescribe): boolean => MERGEABLE.has(d.name);
export const isUndeletable = (d: SObjectDescribe): boolean => !!d.deletable && !/Share$/.test(d.name);
export const isFeedEnabled = (d: SObjectDescribe, has: (name: string) => boolean): boolean => !!d.feedEnabled || (!/__/.test(d.name) && has(`${d.name}Feed`));

export function isSearchable(d: SObjectDescribe, loc: SourceLoc): boolean {
  if (d.partial && !d.searchable) throw new NotImplementedError(`isSearchable() of ${d.name}, which the schema lacks`, loc, 'project-data');
  return !!d.searchable;
}

export const isRecordTypeAvailable = (rt: RecordType): boolean => !!rt.master || (!!rt.active && !rt.unassigned);

export const inDescribeOrder = (types: readonly RecordType[]): RecordType[] => [...types].sort((a, b) => Number(!!a.master) - Number(!!b.master) || Number(a.name > b.name) - Number(a.name < b.name));
