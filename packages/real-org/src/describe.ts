// Trims the REST API's sObject describe to the schema format of @napex/schema.

import { DECIMAL_FIELD_TYPES, defaultByteLength } from '@napex/apex-model';
import { compact, type FieldSchema, type SObjectSchema } from '@napex/schema';

export interface Describe {
  name: string;
  label: string;
  labelPlural?: string;
  keyPrefix: string | null;
  custom: boolean;
  customSetting?: boolean;
  queryable?: boolean;
  createable?: boolean;
  updateable?: boolean;
  deletable?: boolean;
  searchable?: boolean;
  fields: DescribeField[];
  childRelationships?: {
    childSObject: string;
    field: string;
    relationshipName: string | null;
    cascadeDelete?: boolean;
    restrictedDelete?: boolean; junctionIdListNames?: string[]; junctionReferenceTo?: string[];
  }[];
  recordTypeInfos?: {
    developerName: string;
    name: string;
    recordTypeId: string;
    active: boolean;
    master: boolean;
    defaultRecordTypeMapping: boolean;
  }[];
}

export interface DescribeField {
  name: string;
  label: string;
  type: string;
  length?: number;
  precision?: number;
  scale?: number;
  digits?: number;
  nillable?: boolean;
  createable?: boolean;
  updateable?: boolean;
  defaultedOnCreate?: boolean;
  calculated?: boolean;
  inlineHelpText?: string | null;
  relationshipOrder?: number | null;
  calculatedFormula?: string | null;
  formulaTreatNullNumberAsZero?: boolean;
  custom?: boolean;
  externalId?: boolean;
  unique?: boolean;
  caseSensitive?: boolean;
  autoNumber?: boolean;
  idLookup?: boolean;
  nameField?: boolean;
  compoundFieldName?: string | null;
  htmlFormatted?: boolean;
  referenceTo?: string[];
  relationshipName?: string | null;
  namePointing?: boolean;
  cascadeDelete?: boolean;
  restrictedDelete?: boolean; junctionIdListNames?: string[]; junctionReferenceTo?: string[];
  defaultValue?: string | number | boolean | null;
  defaultValueFormula?: string | null;
  picklistValues?: { value: string; label: string | null; active: boolean; defaultValue: boolean; validFor: string | null }[];
  restrictedPicklist?: boolean;
  dependentPicklist?: boolean;
  controllerName?: string | null;
  byteLength?: number;
  filterable?: boolean;
  sortable?: boolean;
  groupable?: boolean;
  aggregatable?: boolean;
  searchPrefilterable?: boolean;
  queryByDistance?: boolean;
  permissionable?: boolean;
  displayLocationInDecimal?: boolean;
  writeRequiresMasterRead?: boolean;
  filteredLookupInfo?: { controllingFields: string[]; optionalFilter: boolean } | null;
}

const DESCRIBE_FLAGS = [['f', 'filterable'], ['s', 'sortable'], ['g', 'groupable'], ['a', 'aggregatable'], ['p', 'searchPrefilterable'], ['q', 'queryByDistance'], ['m', 'permissionable']] as const;

function describedProperties(f: DescribeField): Pick<FieldSchema, 'describeFlags' | 'byteLength'> {
  const flags = f.filterable === undefined ? undefined : DESCRIBE_FLAGS.filter(([, key]) => f[key]).map(([letter]) => letter).join('');
  const bytes = f.byteLength !== undefined && f.byteLength !== defaultByteLength({ type: f.type, length: f.length || undefined }) ? f.byteLength : undefined;
  return compact({ describeFlags: flags, byteLength: bytes });
}

const PICKLISTS = new Set(['picklist', 'multipicklist', 'combobox']);
const TEXT = new Set(['anytype', 'json', 'string', 'textarea', 'email', 'phone', 'url', 'encryptedstring', 'picklist', 'multipicklist', 'combobox']);
export function fromDescribe(d: Describe): SObjectSchema {
  return compact({
    name: d.name,
    label: d.label,
    labelPlural: d.labelPlural,
    keyPrefix: d.keyPrefix ?? undefined,
    custom: d.custom || undefined,
    customSetting: d.customSetting || undefined,
    queryable: d.queryable || undefined,
    createable: d.createable || undefined,
    updateable: d.updateable || undefined,
    deletable: d.deletable || undefined,
    searchable: d.searchable || undefined,
    fields: d.fields.map(fromDescribeField),
    childRelationships: (d.childRelationships ?? []).map((r) =>
      compact({
        childSObject: r.childSObject,
        field: r.field,
        relationshipName: r.relationshipName ?? undefined,
        cascadeDelete: r.cascadeDelete || undefined,
        restrictedDelete: r.restrictedDelete || undefined,
        junctionIdListNames: r.junctionIdListNames?.length ? r.junctionIdListNames : undefined,
        junctionReferenceTo: r.junctionReferenceTo?.length ? r.junctionReferenceTo : undefined,
      }),
    ),
    recordTypes: (d.recordTypeInfos ?? []).map((rt) =>
      compact({
        developerName: rt.developerName,
        name: rt.name,
        id: rt.recordTypeId,
        active: rt.active || undefined,
        master: rt.master || undefined,
        default: rt.defaultRecordTypeMapping || undefined,
      }),
    ),
  } as SObjectSchema);
}

export function fromDescribeField(f: DescribeField): FieldSchema {
  return compact({
    name: f.name,
    label: f.label,
    type: f.type,
    length: TEXT.has(f.type.toLowerCase()) ? f.length : undefined,
    precision: DECIMAL_FIELD_TYPES.has(f.type) ? f.precision : undefined,
    scale: DECIMAL_FIELD_TYPES.has(f.type) ? f.scale : undefined,
    digits: f.type === 'int' || f.type === 'long' ? f.digits : undefined,
    nillable: f.nillable || undefined,
    createable: f.createable || undefined,
    updateable: f.updateable || undefined,
    defaultedOnCreate: f.defaultedOnCreate || undefined,
    calculated: f.calculated || undefined,
    formula: f.calculatedFormula ?? undefined,
    formulaTreatBlanksAs: f.formulaTreatNullNumberAsZero ? 'BlankAsZero' : undefined,
    custom: f.custom || undefined,
    externalId: f.externalId || undefined,
    unique: f.unique || undefined,
    caseSensitive: f.caseSensitive || undefined,
    autoNumber: f.autoNumber || undefined,
    idLookup: f.idLookup || undefined,
    nameField: f.nameField || undefined,
    compoundFieldName: f.compoundFieldName ?? undefined,
    htmlFormatted: f.htmlFormatted || undefined,
    referenceTo: f.referenceTo,
    relationshipName: f.relationshipName ?? undefined,
    namePointing: f.namePointing || undefined,
    cascadeDelete: f.cascadeDelete || undefined,
    restrictedDelete: f.restrictedDelete || undefined,
    defaultValue: f.defaultValue ?? undefined,
    defaultValueFormula: f.defaultValueFormula ?? undefined,
    picklist: PICKLISTS.has(f.type)
      ? (f.picklistValues ?? []).map((p) =>
          compact({
            value: p.value,
            label: p.label ?? p.value,
          unlabeled: p.label === null || undefined,
            active: p.active || undefined,
            default: p.defaultValue || undefined,
            validFor: p.validFor ?? undefined,
          }),
        )
      : undefined,
    restrictedPicklist: f.restrictedPicklist || undefined,
    dependentPicklist: f.dependentPicklist || undefined,
    ...describedProperties(f),
    inlineHelpText: f.inlineHelpText ?? undefined,
    relationshipOrder: f.relationshipOrder ?? undefined,
    displayLocationInDecimal: f.displayLocationInDecimal || undefined,
    writeRequiresMasterRead: f.writeRequiresMasterRead || undefined,
    filteredLookupInfo: f.filteredLookupInfo ?? undefined,
    controllerName: f.controllerName ?? undefined,
  } as FieldSchema);
}
