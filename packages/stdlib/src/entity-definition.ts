// The EntityDefinition a custom metadata record's metadata relationship points at (case metadata/027): the object's Id as the field holds it and the parent's fields.

import { NotImplementedError, findField, newSObject, setField, sobjectOf, string, type ApexObject, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { StoredRecord } from './org-store.ts';

export const ENTITY_DEFINITION = 'EntityDefinition';

/** Whether the field is a metadata relationship to EntityDefinition (`SObjectType__c` of a custom metadata type). */
export const isEntityLookup = (f: FieldDescribe): boolean => f.referenceTo?.length === 1 && f.referenceTo[0] === ENTITY_DEFINITION;

const isCustomObject = (name: string): boolean => /__[ce]$/i.test(name);

/** The Id the field holds for an object: a standard object's name, a custom object's 15-character durable Id (`01I` and 12 characters; the org's are its own, so these are stable stand-ins). */
export function entityId(name: string): string {
  return isCustomObject(name) ? durableId('01I', name) : name;
}

/** A stable 15-character Id of the key prefix for a name. */
function durableId(prefix: string, name: string): string {
  let h = 2166136261;
  for (const c of name.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `${prefix}${h.toString(36).padStart(7, '0')}${name.length.toString(36).padStart(5, '0')}`.slice(0, 15);
}

const NAMES = { name: 'EntityNames' };

/** The object a field value names: the object's name, or the Id `entityId` gave it. */
export function entityName(ctx: NativeContext, value: string): string | undefined {
  if (ctx.sobject(value)) return ctx.sobject(value)!.name;
  const byId = ctx.runState(NAMES, () => new Map(ctx.sobjectNames().filter(isCustomObject).map((n) => [entityId(n), n] as const)));
  return byId.get(value);
}

/** DeveloperName of an object: the name without `__c` or `__e`; other suffixes are unrecorded. */
function developerName(ctx: NativeContext, name: string): string {
  if (/__[ce]$/i.test(name)) return name.slice(0, -3);
  if (/__[a-z]+$/i.test(name)) throw new NotImplementedError(`the DeveloperName of the EntityDefinition ${name}`, ctx.loc);
  return name;
}

/** The EntityDefinition record for a field value, or undefined when it names no object. */
export function entityObject(ctx: NativeContext, value: string): ApexObject | undefined {
  const name = entityName(ctx, value);
  const described = name ? ctx.sobject(name) : undefined;
  const entity = ctx.sobject(ENTITY_DEFINITION);
  if (!name || !described || !entity) return undefined;
  const obj = newSObject(entity);
  const state = sobjectOf(obj)!;
  const set = (field: string, v: string | undefined) => {
    const f = entity.fields.find((x) => x.name === field);
    if (f && v !== undefined) setField(state, f, string(v));
  };
  set('QualifiedApiName', described.name);
  set('DeveloperName', developerName(ctx, described.name));
  set('Label', described.label ?? described.name);
  set('MasterLabel', described.label ?? described.name);
  set('DurableId', entityId(described.name));
  state.readOnly = true;
  return obj;
}

export const FIELD_DEFINITION = 'FieldDefinition';

/** Whether the field is a metadata relationship to FieldDefinition (`SObjectField__c` next to an `SObjectType__c`). */
export const isFieldLookup = (f: FieldDescribe): boolean => f.referenceTo?.length === 1 && f.referenceTo[0] === FIELD_DEFINITION;

/** The object a record's metadata relationship to EntityDefinition names, which the FieldDefinition relationship of the same record is a field of. */
function entityOfRecord(ctx: NativeContext, d: SObjectDescribe, valueOf: (field: FieldDescribe) => Value): string | undefined {
  for (const f of d.fields) {
    if (!isEntityLookup(f)) continue;
    const v = valueOf(f);
    if (v?.t === 'String') return entityName(ctx, v.v);
  }
  return undefined;
}

/** The text a FieldDefinition field holds: `Account.Name` for a standard object, the object's durable Id and the field's for a custom one. */
export function fieldId(entity: string, field: string): string {
  if (!isCustomObject(entity)) return `${entity}.${field}`;
  return `${entityId(entity)}.${durableId('00N', `${entity}.${field}`)}`;
}

/** The FieldDefinition record of a field of the record's object, or undefined when the record names none. */
function fieldObject(ctx: NativeContext, entity: string, field: string): ApexObject | undefined {
  const parent = ctx.sobject(FIELD_DEFINITION);
  const described = ctx.sobject(entity);
  const f = described && findField(described, field);
  if (!parent || !f) return undefined;
  const obj = newSObject(parent);
  const state = sobjectOf(obj)!;
  const set = (name: string, v: string | undefined) => {
    const d = parent.fields.find((x) => x.name === name);
    if (d && v !== undefined) setField(state, d, string(v));
  };
  set('QualifiedApiName', f.name);
  set('DeveloperName', /__c$/i.test(f.name) ? f.name.slice(0, -3) : f.name);
  set('Label', f.label ?? f.name);
  set('MasterLabel', f.label ?? f.name);
  set('DurableId', fieldId(described.name, f.name));
  state.readOnly = true;
  return obj;
}

/** What a metadata relationship to FieldDefinition holds for a field named in the record's source: the field's durable Id. Undefined when the record names no object or field. */
export function fieldDefinitionValue(ctx: NativeContext, d: SObjectDescribe, valueOf: (field: FieldDescribe) => Value, raw: string): string | undefined {
  const entity = entityOfRecord(ctx, d, valueOf);
  return entity && ctx.sobject(entity) && findField(ctx.sobject(entity)!, raw) ? fieldId(ctx.sobject(entity)!.name, findField(ctx.sobject(entity)!, raw)!.name) : undefined;
}

/** The stored form of the FieldDefinition of a record's field, for a query that reads through the relationship. */
export function fieldRecord(ctx: NativeContext, d: SObjectDescribe, valueOf: (field: FieldDescribe) => Value, value: Value): StoredRecord | undefined {
  const entity = entityOfRecord(ctx, d, valueOf);
  if (!entity || value?.t !== 'String') return undefined;
  const field = value.v.includes('.') ? value.v.slice(value.v.indexOf('.') + 1) : value.v;
  // The durable Id of a custom object's field holds a hash; the record's source name is what a Napex run knows.
  const named = ctx.sobject(entity) && [...(ctx.sobject(entity)!.fields)].find((f) => fieldId(entity, f.name) === value.v)?.name;
  const obj = fieldObject(ctx, entity, named ?? field);
  if (!obj) return undefined;
  const state = sobjectOf(obj)!;
  return { id: value.v, describe: state.describe, deleted: false, fields: new Map(state.fields) };
}

/** The stored form of the EntityDefinition, for a query that reads through the relationship. */
export function entityRecord(ctx: NativeContext, value: Value): StoredRecord | undefined {
  if (value?.t !== 'String') return undefined;
  const obj = entityObject(ctx, value.v);
  if (!obj) return undefined;
  const state = sobjectOf(obj)!;
  return { id: entityId(entityName(ctx, value.v)!), describe: state.describe, deleted: false, fields: new Map(state.fields) };
}
