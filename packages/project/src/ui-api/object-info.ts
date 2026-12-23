// The wire adapters getObjectInfo and getObjectInfos: an object's labels, fields, record types and relationships as far as the schema has them.
// The keys are those of ObjectInfoRepresentation (@salesforce/lds-adapters-uiapi) and of the getObjectInfo test data of trailheadapps/lwc-recipes.

import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import type { Json } from '../live-org.ts';
import { compoundParts, type Part } from './compound.ts';
import { canRead, canSee, canSet, describeOf, isTextName, labelOf,nameFields, objectName, type Args, type Ui } from './context.ts';
import { notFound, readError, UiError } from './errors.ts';
import { defaultRecordTypeId, recordTypeInfo, recordTypesOf } from './record-types.ts';

const LEFT_OUT = 'not in the schema, left out of object info: themeInfo, eTag, layoutable, compactLayoutable, searchLayoutable, mruEnabled, associateEntityType, associateParentEntity, and each field\'s filterable, sortable, searchPrefilterable, externalId, maskType, referenceTargetField, filteredLookupInfo and highScaleNumber; the junction lists of child relationships are given empty';

const DATA_TYPES: { [type: string]: string } = {
  boolean: 'Boolean',
  int: 'Int',
  long: 'Long',
  double: 'Double',
  currency: 'Currency',
  percent: 'Percent',
  date: 'Date',
  datetime: 'DateTime',
  time: 'Time',
  picklist: 'Picklist',
  multipicklist: 'MultiPicklist',
  combobox: 'ComboBox',
  reference: 'Reference',
  textarea: 'TextArea',
  phone: 'Phone',
  email: 'Email',
  url: 'Url',
  address: 'Address',
  location: 'Location',
  base64: 'Base64',
  encryptedstring: 'EncryptedString',
};

/** The object of the name, which the user may read. */
export function readableObject(ui: Ui, name: string): SObjectSchema {
  const d = describeOf(ui, name);
  if (!d) throw notFound();
  if (!canRead(ui, d)) throw readError(403, 'INSUFFICIENT_ACCESS', `You do not have access to ${d.name}`);
  return d;
}

/** `compound`, `compoundFieldName`, `compoundComponentName` and `extraTypeInfo`, as far as names and types tell them. */
function kindInfo(f: FieldSchema, parts: Map<string, Part>): { [key: string]: Json } {
  const part = parts.get(f.name);
  const compound = [...parts.values()].some((p) => p.of === f.name);
  const extra = f.type === 'textarea' ? (f.htmlFormatted ? 'RichTextArea' : 'PlainTextArea') : compound && f.name === 'Name' ? 'PersonName' : null;
  return { compound, compoundFieldName: part?.of ?? null, compoundComponentName: part?.component ?? null, extraTypeInfo: extra };
}

function fieldInfo(ui: Ui, d: SObjectSchema, f: FieldSchema, parts: Map<string, Part>): Json {
  const targets = (f.referenceTo ?? []).map((name) => ui.ctx.sobject(name, { describing: true }));
  return {
    ...kindInfo(f, parts),
    apiName: f.name,
    calculated: !!f.calculated,
    controllerName: f.controllerName ?? null,
    controllingFields: f.controllerName ? [f.controllerName] : [],
    createable: !!f.createable && canSet(ui, d, f),
    custom: !!f.custom,
    // The Id field is a String in the recipes' data.
    dataType: DATA_TYPES[f.type] ?? 'String',
    htmlFormatted: !!f.htmlFormatted,
    inlineHelpText: f.inlineHelpText ?? null,
    label: labelOf(ui, d, f),
    length: f.length || (f.type === 'id' || f.type === 'reference' ? 18 : 0),
    nameField: !!f.nameField,
    polymorphicForeignKey: (f.referenceTo?.length ?? 0) > 1,
    precision: f.precision ?? 0,
    reference: !!f.referenceTo?.length,
    referenceToInfos: targets.flatMap((t) => (t ? [{ apiName: t.name, nameFields: nameFields(t) }] : [])),
    relationshipName: f.relationshipName ?? null,
    // Every field that always has a value, the system's and checkboxes too (the recipes' data).
    required: !f.nillable || isTextName(d, f),
    scale: f.scale ?? 0,
    unique: !!f.unique,
    updateable: !!f.updateable && canSet(ui, d, f),
  };
}

/** `{Controller: {Dependent: {…}}}`, from the fields that no other controls. */
function dependentFields(fields: FieldSchema[]): Json {
  const under = (name: string, seen: string[]): { [name: string]: Json } =>
    Object.fromEntries(fields.filter((f) => f.controllerName === name && !seen.includes(f.name)).map((f) => [f.name, under(f.name, [...seen, f.name])]));
  const roots = [...new Set(fields.flatMap((f) => f.controllerName ?? []))].filter((name) => !fields.find((f) => f.name === name)?.controllerName);
  return Object.fromEntries(roots.map((name) => [name, under(name, [name])]));
}

export function objectInfo(ui: Ui, name: string): Json {
  const d = readableObject(ui, name);
  ui.warn(LEFT_OUT);
  if (d.partial) ui.warn(`the fields of ${d.name} are only partly known: the object info may lack some`);
  const fields = d.fields.filter((f) => canSee(ui, d, f));
  const may = (op: 'create' | 'edit' | 'delete') => ui.access.canObject(d, op);
  const language = ui.ctx.user().language;
  const translated = language ? d.translations?.[language] : undefined;
  const parts = compoundParts(d);
  return {
    apiName: d.name,
    childRelationships: (d.childRelationships ?? []).flatMap((r) => {
      const child = r.relationshipName ? ui.ctx.sobject(r.childSObject, { describing: true }) : undefined;
      // The junction properties of a relationship are not in the schema.
      return child && canRead(ui, child) ? [{ childObjectApiName: child.name, fieldName: r.field, junctionIdListNames: [], junctionReferenceTo: [], relationshipName: r.relationshipName! }] : [];
    }),
    createable: !!d.createable && may('create'),
    custom: !!d.custom,
    defaultRecordTypeId: defaultRecordTypeId(ui, d),
    deletable: !!d.deletable && may('delete'),
    dependentFields: dependentFields(fields),
    feedEnabled: !!d.feedEnabled,
    fields: Object.fromEntries(fields.map((f) => [f.name, fieldInfo(ui, d, f, parts)])),
    keyPrefix: d.keyPrefix ?? null,
    label: translated?.label ?? d.label ?? d.name,
    labelPlural: translated?.labelPlural ?? d.labelPlural ?? null,
    nameFields: nameFields(d),
    queryable: !!d.queryable,
    recordTypeInfos: Object.fromEntries(recordTypesOf(ui, d).map((t) => [t.id, recordTypeInfo(t)])),
    searchable: !!d.searchable,
    updateable: !!d.updateable && may('edit'),
  };
}

export const getObjectInfo = (ui: Ui, request: Args): Json => objectInfo(ui, objectName(ui, request.objectApiName));

export function getObjectInfos(ui: Ui, request: Args): Json {
  const names = (Array.isArray(request.objectApiNames) ? request.objectApiNames : []).map((given) => objectName(ui, given));
  return {
    results: names.map((name) => {
      try {
        return { statusCode: 200, result: objectInfo(ui, name) };
      } catch (err) {
        if (!(err instanceof UiError)) throw err;
        return { statusCode: err.error.status, result: err.error.body };
      }
    }),
  };
}
