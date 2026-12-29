// The schema of one object and its fields from their Metadata API XML: the object's settings, record types, and each field's type, picklist, formula and relationships.

import type { RecordType } from '@napex/apex-model';
import { compact, type FieldSchema, type PicklistEntry, type SObjectSchema } from '../format.ts';
import { qualify, qualifyFormula, qualifyPath } from '../layering/namespace.ts';
import { rollupOf } from '../rollups.ts';
import { LAST_ACTIVITY_DATE, SETUP_OWNER_ID, systemFields } from './source-fields.ts';
import { childFlag as flag, childNumber as num, childText, childrenNamed, type XmlNode } from './xml.ts';

const FIELD_TYPES: Record<string, string> = {
  AutoNumber: 'string',
  Checkbox: 'boolean',
  Currency: 'currency',
  Date: 'date',
  DateTime: 'datetime',
  Email: 'email',
  EncryptedText: 'encryptedstring',
  ExternalLookup: 'reference',
  Hierarchy: 'reference',
  Html: 'textarea',
  IndirectLookup: 'reference',
  Location: 'location',
  LongTextArea: 'textarea',
  Lookup: 'reference',
  MasterDetail: 'reference',
  MetadataRelationship: 'reference',
  MultiselectPicklist: 'multipicklist',
  Number: 'double',
  Percent: 'percent',
  Phone: 'phone',
  Picklist: 'picklist',
  Summary: 'double',
  Text: 'string',
  TextArea: 'textarea',
  Time: 'time',
  Url: 'url',
};

const SUFFIXES = ['__c', '__mdt', '__e', '__x', '__b'];
const isCustom = (name: string) => SUFFIXES.some((s) => name.endsWith(s));

export function newObject(name: string): SObjectSchema {
  const custom = isCustom(name);
  const access = /__mdt$/i.test(name) ? { queryable: true } : /__e$/i.test(name) ? { createable: true } : { queryable: true, createable: true, updateable: true, deletable: true };
  return compact({
    name,
    label: name,
    custom: custom || undefined,
    ...access,
    partial: custom ? undefined : true,
    partialChildren: true,
    fields: custom ? systemFields(name) : [{ name: 'Id', label: 'Record ID', type: 'id', defaultedOnCreate: true, idLookup: true }],
  } as SObjectSchema);
}

export function addRecordType(obj: SObjectSchema, rt: XmlNode, developerName: string): void {
  const picklistDefaults: Record<string, string> = {};
  const picklistValues: Record<string, string[]> = {};
  for (const p of childrenNamed(rt, 'picklistValues')) {
    const field = childText(p, 'picklist');
    if (field) picklistValues[field] = childrenNamed(p, 'values').map((v) => decodeURIComponent(childText(v, 'fullName') ?? ''));
    const marked = childrenNamed(p, 'values').find((v) => childText(v, 'default') === 'true');
    const value = marked && childText(marked, 'fullName');
    if (field && value) picklistDefaults[field] = decodeURIComponent(value);
  }
  const recordType = compact({ developerName, name: childText(rt, 'label') ?? developerName, active: flag(rt, 'active') || undefined, picklistDefaults: Object.keys(picklistDefaults).length ? picklistDefaults : undefined, picklistValues: Object.keys(picklistValues).length ? picklistValues : undefined } as RecordType);
  obj.recordTypes = [...(obj.recordTypes ?? []).filter((r) => r.developerName !== developerName), recordType];
}

export function applyObjectMeta(obj: SObjectSchema, meta: XmlNode): void {
  obj.label = childText(meta, 'label') ?? obj.label;
  const plural = childText(meta, 'pluralLabel');
  if (plural) obj.labelPlural = plural;
  if (childText(meta, 'publishBehavior') === 'PublishImmediately') obj.publishImmediately = true;
  const feeds = childText(meta, 'enableFeeds');
  if (feeds) obj.feedEnabled = feeds === 'true';
  if (childText(meta, 'enableSearch') === 'true') obj.searchable = true;
  if (childText(meta, 'enableReports') === 'true' || childText(meta, 'deploymentStatus') === 'InDevelopment') obj.unrecordedSettings = true;
  const settingsType = childText(meta, 'customSettingsType');
  if (settingsType) {
    obj.customSetting = true;
    obj.labelPlural ??= obj.label;
    obj.fields = obj.fields.filter((f) => f.name !== 'OwnerId');
    obj.fields = [...obj.fields, { ...SETUP_OWNER_ID }];
    obj.searchable = true;
    if (settingsType === 'List') obj.fields = obj.fields.map((f) => (f.name === 'Name' ? { ...f, length: 38, nillable: undefined } : f));
  }
  if (childText(meta, 'enableActivities') === 'true' && obj.custom) {
    obj.activities = true;
    if (!obj.fields.some((f) => f.name === LAST_ACTIVITY_DATE.name)) obj.fields = [...obj.fields, { ...LAST_ACTIVITY_DATE }];
  }
  if (childText(meta, 'enableHistory') === 'true') obj.history = true;
  const sharing = childText(meta, 'sharingModel');
  if (sharing) obj.sharingModel = sharing;
  const external = childText(meta, 'externalSharingModel');
  if (external) obj.externalSharingModel = external;
  if (sharing === 'ControlledByParent') obj.fields = obj.fields.filter((f) => f.name !== 'OwnerId');
  const nameField = meta.children.find((c) => c.name === 'nameField');
  if (nameField && obj.custom) {
    if (childText(nameField, 'trackHistory') === 'true') {
      obj.trackedFields = [...new Set([...(obj.trackedFields ?? []), 'Name'])];
      obj.history = true;
    }
    const autoNumber = childText(nameField, 'type') === 'AutoNumber';
    const name = obj.fields.find((f) => f.name === 'Name');
    if (name) {
      name.label = childText(nameField, 'label') ?? name.label;
      if (autoNumber) {
        Object.assign(name, compact({ autoNumber: true, defaultedOnCreate: true, displayFormat: childText(nameField, 'displayFormat'), startingNumber: num(nameField, 'startingNumber') }));
        delete name.nillable;
        delete name.createable;
        delete name.updateable;
      }
    }
  }
}

export function without(field: FieldSchema, ...flags: ('createable' | 'updateable')[]): FieldSchema {
  const out = { ...field };
  for (const flag of flags) delete out[flag];
  return out;
}

export function picklistValue(v: XmlNode): PicklistEntry {
  const value = childText(v, 'fullName') ?? '';
  return compact({ value, label: childText(v, 'label') ?? value, active: childText(v, 'isActive') === 'false' ? undefined : true, default: flag(v, 'default') || undefined } as PicklistEntry);
}

function treatBlanksAs(text: string | undefined): FieldSchema['formulaTreatBlanksAs'] {
  return text === 'BlankAsZero' || text === 'BlankAsBlank' ? text : undefined;
}

const NOT_NAME_POINTING = new Set(['Lookup', 'MasterDetail', 'MetadataRelationship']);

export function fieldFromXml(f: XmlNode, objectName: string, valueSets: Map<string, PicklistEntry[]>, namespace?: string): FieldSchema {
  const name = qualify(namespace, childText(f, 'fullName') ?? '');
  const mdType = childText(f, 'type');
  const formula = qualifyFormula(namespace, childText(f, 'formula'));
  const summary = childText(f, 'summaryOperation');
  const calculated = !!formula || !!summary;
  const type = mdType ? (FIELD_TYPES[mdType] ?? mdType.toLowerCase()) : 'string';
  const required = flag(f, 'required') || mdType === 'MasterDetail';
  const valueSet = f.children.find((c) => c.name === 'valueSet');
  let picklist: PicklistEntry[] | undefined;
  let controllerName: string | undefined;
  if (valueSet) {
    const definition = valueSet.children.find((c) => c.name === 'valueSetDefinition');
    const setName = childText(valueSet, 'valueSetName');
    picklist = definition ? childrenNamed(definition, 'value').map(picklistValue) : setName ? (valueSets.get(setName) ?? []) : [];
    controllerName = qualifyPath(namespace, childText(valueSet, 'controllingField'));
    if (controllerName) {
      const settings = childrenNamed(valueSet, 'valueSettings').map((s) => ({ value: childText(s, 'valueName'), by: childrenNamed(s, 'controllingFieldValue').map((c) => c.text.trim()) }));
      picklist = picklist?.map((p) => ({ ...p, controlledBy: settings.find((s) => s.value === p.value)?.by ?? [] }));
    }
  }
  const referenceTo = qualifyPath(namespace, childText(f, 'referenceTo'));
  const custom = name.endsWith('__c');
  const length = num(f, 'length') ?? (mdType === 'Url' ? 255 : mdType === 'Email' ? 80 : mdType === 'Phone' ? 40 : mdType === 'Picklist' || mdType === 'TextArea' ? 255 : undefined);
  const autoNumber = mdType === 'AutoNumber';
  const writable = !calculated && !autoNumber && mdType !== 'Location';
  return compact({
    name,
    label: childText(f, 'label') ?? name,
    type,
    length: type === 'string' || type === 'textarea' || type === 'url' || type === 'email' || type === 'phone' || type === 'picklist' || type === 'encryptedstring' ? (formula && type === 'string' ? 1300 : (length ?? (autoNumber ? 30 : undefined))) : undefined,
    precision: formula && (type === 'double' || type === 'currency' || type === 'percent') ? 18 : summary ? 18 : num(f, 'precision'),
    scale: num(f, 'scale'),
    nillable: !required && !autoNumber && type !== 'boolean' ? true : undefined,
    createable: writable ? true : undefined,
    updateable: writable && mdType !== 'MasterDetail' ? true : flag(f, 'reparentableMasterDetail') ? true : undefined,
    defaultedOnCreate: type === 'boolean' || autoNumber || childText(f, 'defaultValue') !== undefined || (type === 'picklist' && picklist?.some((p) => p.default)) ? true : undefined,
    calculated: calculated || undefined,
    rollup: summary ? rollupOf({
      foreignKey: qualifyPath(namespace, childText(f, 'summaryForeignKey')),
      operation: summary,
      summarizedField: qualifyPath(namespace, childText(f, 'summarizedField')),
      filters: childrenNamed(f, 'summaryFilterItems').map((i) => ({ field: qualifyPath(namespace, childText(i, 'field')), operation: childText(i, 'operation'), value: childText(i, 'value'), valueField: qualifyPath(namespace, childText(i, 'valueField')) })),
    }) : undefined,
    formula: formula,
    formulaTreatBlanksAs: formula ? (treatBlanksAs(childText(f, 'formulaTreatBlanksAs')) ?? 'BlankAsBlank') : undefined,
    custom: custom || undefined,
    inlineHelpText: childText(f, 'inlineHelpText'),
    fromSource: true,
    externalId: flag(f, 'externalId') || undefined,
    unique: flag(f, 'unique') || undefined,
    caseSensitive: flag(f, 'caseSensitive') || undefined,
    autoNumber: autoNumber || undefined,
    displayFormat: autoNumber ? childText(f, 'displayFormat') : undefined,
    startingNumber: autoNumber ? num(f, 'startingNumber') : undefined,
    idLookup: flag(f, 'externalId') || flag(f, 'unique') || autoNumber ? true : undefined,
    htmlFormatted: mdType === 'Html' ? true : undefined,
    referenceTo: referenceTo ? [referenceTo] : mdType === 'Hierarchy' ? [objectName] : undefined,
    relationshipName: referenceTo || mdType === 'Hierarchy' ? (custom ? `${name.slice(0, -3)}__r` : name.replace(/Id$/, '')) : undefined,
    namePointingUnrecorded: type === 'reference' && !(custom && NOT_NAME_POINTING.has(mdType!)) ? true : undefined,
    cascadeDelete: mdType === 'MasterDetail' || childText(f, 'deleteConstraint') === 'Cascade' ? true : undefined,
    restrictedDelete: childText(f, 'deleteConstraint') === 'Restrict' ? true : undefined,
    defaultValue: type === 'boolean' ? childText(f, 'defaultValue') === 'true' || undefined : undefined,
    defaultValueFormula: type !== 'boolean' ? qualifyFormula(namespace, childText(f, 'defaultValue')) : undefined,
    picklist,
    restrictedPicklist: valueSet && flag(valueSet, 'restricted') ? true : undefined,
    dependentPicklist: controllerName ? true : undefined,
    controllerName,
    displayLocationInDecimal: flag(f, 'displayLocationInDecimal') || undefined,
    writeRequiresMasterRead: flag(f, 'writeRequiresMasterRead') || undefined,
    filteredLookupInfo: filteredLookupInfoOf(f, namespace),
    lookupFilter: lookupFilterOf(f, namespace),
  } as FieldSchema);
}

function filteredLookupInfoOf(f: XmlNode, namespace: string | undefined): FieldSchema['filteredLookupInfo'] {
  const filter = f.children.find((c) => c.name === 'lookupFilter');
  if (!filter || !flag(filter, 'active')) return undefined;
  const sources = childrenNamed(filter, 'filterItems')
    .flatMap((i) => [childText(i, 'field'), childText(i, 'valueField')])
    .flatMap((path) => (path?.startsWith('$Source.') ? [qualify(namespace, path.split('.')[1]!)] : []));
  return { controllingFields: [...new Set(sources)].sort(), optionalFilter: flag(filter, 'isOptional') };
}

function lookupFilterOf(f: XmlNode, namespace: string | undefined): FieldSchema['lookupFilter'] {
  const filter = f.children.find((c) => c.name === 'lookupFilter');
  if (!filter || !flag(filter, 'active') || flag(filter, 'isOptional')) return undefined;
  const path = (text: string | undefined) => text?.split('.').map((part) => (part.startsWith('$') ? part : qualify(namespace, part))).join('.');
  return compact({
    items: childrenNamed(filter, 'filterItems').map((i) => compact({ field: path(childText(i, 'field')) ?? '', operation: childText(i, 'operation') ?? '', value: childText(i, 'value'), valueField: path(childText(i, 'valueField')) })),
    logic: childText(filter, 'booleanFilter'),
    message: childText(filter, 'errorMessage'),
  });
}

export function typedValue(v: XmlNode): string | number | boolean | null {
  if (v.attrs['xsi:nil'] === 'true') return null;
  const t = v.attrs['xsi:type'] ?? 'xsd:string';
  if (t === 'xsd:boolean') return v.text === 'true';
  if (t === 'xsd:double' || t === 'xsd:int' || t === 'xsd:long') return Number(v.text);
  return v.text;
}
