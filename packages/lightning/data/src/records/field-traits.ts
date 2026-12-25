// The describe traits of an object and its fields in object info, from the kinds that are recorded.
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { Json } from '../shapes.ts';
import { unrecorded } from '../unrecorded.ts';

const SYSTEM = new Set(['Id', 'IsDeleted', 'CreatedById', 'CreatedDate', 'LastModifiedById', 'LastModifiedDate', 'SystemModstamp', 'Name', 'OwnerId', 'RecordTypeId']);

const SEARCHED = new Set(['boolean', 'currency', 'date', 'datetime', 'double', 'email', 'id', 'phone', 'percent', 'picklist', 'reference', 'string', 'time', 'url']);

const LONG_TEXT = 255;

function filtering(f: FieldSchema): { filterable: boolean; sortable: boolean } | undefined {
  if (f.type === 'textarea') return (f.length ?? 0) > LONG_TEXT ? { filterable: false, sortable: false } : undefined;
  if (f.type === 'multipicklist') return { filterable: true, sortable: false };
  if (f.type === 'location') return { filterable: false, sortable: false };
  return SEARCHED.has(f.type) ? { filterable: true, sortable: true } : undefined;
}

function defaultValueOf(f: FieldSchema, what: string): Json {
  if (f.type === 'boolean') return !!f.defaultValue;
  if (f.defaultValueFormula) return unrecorded(`the defaultValue of ${what}, which has a default formula`);
  return f.picklist?.find((v) => v.default)?.value ?? null;
}

export function fieldTraits(d: SObjectSchema, f: FieldSchema): { [key: string]: Json } {
  const what = `${d.name}.${f.name} in object info`;
  const known = f.custom || SYSTEM.has(f.name);
  const searched = known ? filtering(f) : undefined;
  return {
    defaultValue: defaultValueOf(f, what),
    defaultedOnCreate: !!f.defaultedOnCreate,
    digits: f.digits ?? 0,
    externalId: !!f.externalId,
    filterable: searched ? searched.filterable : unrecorded(`filterable of ${what}`),
    sortable: searched ? searched.sortable : unrecorded(`sortable of ${what}`),
    filteredLookupInfo: f.custom && f.referenceTo?.length ? unrecorded(`filteredLookupInfo of ${what}`) : null,
    highScaleNumber: false,
    maskType: f.type === 'encryptedstring' ? unrecorded(`maskType of ${what}`) : null,
    referenceTargetField: null,
    searchPrefilterable: d.custom ? false : unrecorded(`searchPrefilterable of ${what}`),
  };
}

export function objectTraits(d: SObjectSchema): { [key: string]: Json } {
  const own = (name: string, value: Json): Json => (d.custom ? value : unrecorded(`${name} of ${d.name} in object info`));
  const unsearched = (name: string): Json => (d.custom && !d.searchable ? false : unrecorded(`${name} of ${d.name} in object info`));
  return {
    associateEntityType: own('associateEntityType', null),
    associateParentEntity: own('associateParentEntity', null),
    compactLayoutable: own('compactLayoutable', true),
    layoutable: own('layoutable', true),
    mruEnabled: unsearched('mruEnabled'),
    searchLayoutable: unsearched('searchLayoutable'),
    themeInfo: own('themeInfo', { color: '747E96', iconUrl: null }),
  };
}

const CLONE_SOURCE: { [key: string]: Json } = {
  apiName: 'CloneSourceId',
  calculated: false,
  compound: false,
  compoundComponentName: null,
  compoundFieldName: null,
  controllerName: null,
  controllingFields: [],
  createable: false,
  custom: false,
  dataType: 'Reference',
  defaultValue: null,
  defaultedOnCreate: false,
  digits: 0,
  externalId: false,
  extraTypeInfo: null,
  filterable: true,
  filteredLookupInfo: null,
  highScaleNumber: false,
  htmlFormatted: false,
  inlineHelpText: null,
  label: 'Clone Source',
  length: 18,
  maskType: null,
  nameField: false,
  polymorphicForeignKey: false,
  precision: 0,
  reference: true,
  referenceTargetField: null,
  referenceToInfos: [],
  relationshipName: null,
  required: false,
  scale: 0,
  searchPrefilterable: false,
  sortable: true,
  unique: false,
  updateable: false,
};

export const platformFields = (d: SObjectSchema): { [name: string]: Json } => (d.custom ? { CloneSourceId: CLONE_SOURCE } : {});

const PERSON_NAMED = new Set(['User', 'Contact']);
const PERSON_PARTS = ['FirstName', 'LastName', 'Name'];
const UNKNOWN_NAMES = new Set(['Lead']);

export function referencedNames(t: { name: string }, names: string[]): Json {
  if (PERSON_NAMED.has(t.name)) return PERSON_PARTS;
  return UNKNOWN_NAMES.has(t.name) ? unrecorded(`nameFields of ${t.name}`) : names;
}
