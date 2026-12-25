// The wire adapters getObjectInfo and getObjectInfos: an object's labels, fields, record types and relationships, as far as the schema has them.
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { ChildRelationship } from '@napex/apex-model';
import type { Json } from './shapes.ts';
import { compoundParts, customAddressEntries, type Part } from './records/compound.ts';
import { canRead, canSee, describeOf, isTextName, labelOf,nameFields, objectName, type Args, type Ui } from './context.ts';
import { noAccess, notFound, readError, UiError } from './errors.ts';
import { fieldTraits, objectTraits, platformFields, referencedNames } from './records/field-traits.ts';
import { defaultRecordTypeId, recordTypeInfo, recordTypesOf } from './picklists/record-types.ts';
import { unrecorded } from './unrecorded.ts';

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

const NOT_SERVED = new Set(['Solution']);

export function readableObject(ui: Ui, name: string): SObjectSchema {
  const d = accessibleObject(ui, name);
  if (NOT_SERVED.has(d.name)) throw readError(400, 'INVALID_TYPE', `Object ${d.name} is not supported in UI API`);
  return d;
}

export function accessibleObject(ui: Ui, name: string): SObjectSchema {
  const d = describeOf(ui, name);
  if (!d) throw notFound();
  if (!canRead(ui, d)) throw noAccess();
  return d;
}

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
    ...fieldTraits(d, f),
    apiName: f.name,
    calculated: !!f.calculated,
    controllerName: f.controllerName ?? null,
    controllingFields: f.controllerName ? [f.controllerName] : [],
    createable: ui.access.writable(d, f, 'create'),
    custom: !!f.custom,
    dataType: DATA_TYPES[f.type] ?? 'String',
    htmlFormatted: !!f.htmlFormatted,
    inlineHelpText: f.inlineHelpText ?? null,
    label: labelOf(ui, d, f),
    length: f.type === 'multipicklist' ? 4099 : f.length || (f.type === 'id' || f.type === 'reference' ? 18 : 0),
    nameField: !!f.nameField,
    polymorphicForeignKey: (f.referenceTo?.length ?? 0) > 1,
    precision: f.type === 'multipicklist' ? unrecorded(`the precision of ${d.name}.${f.name} in object info`) : f.precision ?? 0,
    reference: !!f.referenceTo?.length,
    referenceToInfos: targets.flatMap((t) => (t ? [{ apiName: t.name, nameFields: referencedNames(t, nameFields(t)) }] : [])),
    relationshipName: f.relationshipName ?? null,
    required: !f.nillable || (!d.custom && isTextName(d, f)),
    scale: f.scale ?? 0,
    unique: !!f.unique,
    updateable: ui.access.writable(d, f, 'update'),
  };
}

function openShare(d: SObjectSchema): ChildRelationship[] {
  if (!d.custom || d.sharingModel !== 'ReadWrite') return [];
  return [{ childSObject: `${d.name.slice(0, -'__c'.length)}__Share`, field: 'ParentId', relationshipName: 'Shares' }];
}

const administers = (ui: Ui): boolean => (ui.access.profile()?.name ?? 'System Administrator') === 'System Administrator';

function dependentFields(fields: FieldSchema[]): Json {
  const under = (name: string, seen: string[]): { [name: string]: Json } =>
    Object.fromEntries(fields.filter((f) => f.controllerName === name && !seen.includes(f.name)).map((f) => [f.name, under(f.name, [...seen, f.name])]));
  const roots = [...new Set(fields.flatMap((f) => f.controllerName ?? []))].filter((name) => !fields.find((f) => f.name === name)?.controllerName);
  return Object.fromEntries(roots.map((name) => [name, under(name, [name])]));
}

function junctionFields(d: SObjectSchema): { [name: string]: Json } {
  const names = (d.childRelationships ?? []).flatMap((r) => r.junctionIdListNames ?? []);
  return Object.fromEntries(names.map((name) => [name, unrecorded(`${d.name}.${name} in object info`)]));
}

export function objectInfo(ui: Ui, name: string): Json {
  const d = readableObject(ui, name);
  if (d.partial) ui.warn(`the fields of ${d.name} are only partly known: the object info may lack some`);
  const fields = d.fields.filter((f) => canSee(ui, d, f));
  const may = (op: 'create' | 'edit' | 'delete') => ui.access.canObject(d, op);
  const language = ui.ctx.user().language;
  const translated = language ? d.translations?.[language] : undefined;
  const parts = compoundParts(d);
  return {
    ...objectTraits(d),
    apiName: d.name,
    childRelationships: administers(ui) ? [...(d.childRelationships ?? []), ...openShare(d)].flatMap((r) => {
      const child = r.relationshipName ? ui.ctx.sobject(r.childSObject, { describing: true }) : undefined;
      const name = child?.name ?? (r.childSObject.endsWith('__Share') ? r.childSObject : undefined);
      return name && (!child || canRead(ui, child)) ? [{ childObjectApiName: name, fieldName: r.field, junctionIdListNames: [...(r.junctionIdListNames ?? [])], junctionReferenceTo: [...(r.junctionReferenceTo ?? [])], relationshipName: r.relationshipName! }] : [];
    }).sort((a, b) => a.childObjectApiName.localeCompare(b.childObjectApiName)) : unrecorded(`the childRelationships of ${d.name} for a user who is not an administrator`),
    createable: !!d.createable && may('create'),
    custom: !!d.custom,
    defaultRecordTypeId: defaultRecordTypeId(ui, d),
    deletable: !!d.deletable && may('delete'),
    dependentFields: dependentFields(fields),
    feedEnabled: !!d.feedEnabled,
    fields: { ...junctionFields(d), ...platformFields(d), ...Object.fromEntries(fields.map((f) => [f.name, fieldInfo(ui, d, f, parts)])), ...customAddressEntries(d, fields) },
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

const escaped = (text: string): string => text.replaceAll("'", '&#39;');

function notListed(): UiError {
  const refused = noAccess();
  const [first] = refused.error.body as { errorCode: string; message: string }[];
  return new UiError(403, [{ errorCode: 'FORBIDDEN', message: escaped(first!.message) }]);
}

export function getObjectInfos(ui: Ui, request: Args): Json {
  const names = (Array.isArray(request.objectApiNames) ? request.objectApiNames : []).map((given) => objectName(ui, given));
  return {
    results: names.map((name) => {
      try {
        return { statusCode: 200, result: objectInfo(ui, name) };
      } catch (err) {
        if (!(err instanceof UiError)) throw err;
        const refused = err.error.status === 404 ? notListed() : err;
        return { statusCode: refused.error.status, result: refused.error.body };
      }
    }),
  };
}
