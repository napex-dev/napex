// The EntityDefinition a custom metadata record's metadata relationship points at (case metadata/027): the object's Id as the field holds it and the parent's fields.

import { NotImplementedError, findField, newSObject, setField, sobjectOf, string, type ApexObject, type FieldDescribe, type SourceLoc, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { StoredRecord } from './store/held-store.ts';
import type { OrgRun } from './run/run-state.ts';

export const ENTITY_DEFINITION = 'EntityDefinition';

export const QUERY_BATCH_ROWS = 200;

export const ENTITY_QUERY_MORE = 'EntityDefinition does not support queryMore(), use LIMIT to restrict the results to a single batch';

export const isEntityLookup = (f: FieldDescribe): boolean => f.referenceTo?.length === 1 && f.referenceTo[0] === ENTITY_DEFINITION;

const isCustomObject = (name: string): boolean => /__(c|e|mdt)$/i.test(name);

export function entityId(name: string): string {
  return isCustomObject(name) ? durableId('01I', name) : name;
}

function durableId(prefix: string, name: string): string {
  let h = 2166136261;
  for (const c of name.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return `${prefix}000${h.toString(36).padStart(7, '0')}${name.length.toString(36).padStart(2, '0')}`;
}

const NAMES = new WeakMap<OrgRun, ReadonlyMap<string, string>>();

export function entityName(run: OrgRun, value: string): string | undefined {
  const described = run.host.sobject(value);
  if (described) return described.name;
  let byId = NAMES.get(run);
  if (!byId) NAMES.set(run, (byId = new Map(run.host.sobjectNames().filter(isCustomObject).map((n) => [entityId(n), n] as const))));
  return byId.get(value);
}

function developerName(name: string, loc: SourceLoc): string {
  if (/__[ce]$/i.test(name)) return name.slice(0, -3);
  if (/__[a-z]+$/i.test(name)) throw new NotImplementedError(`the DeveloperName of the EntityDefinition ${name}`, loc);
  return name;
}

function entityObject(run: OrgRun, value: string, loc: SourceLoc): ApexObject | undefined {
  const name = entityName(run, value);
  const described = name ? run.host.sobject(name) : undefined;
  const entity = run.host.sobject(ENTITY_DEFINITION);
  if (!name || !described || !entity) return undefined;
  const obj = newSObject(entity);
  const state = sobjectOf(obj)!;
  const set = (field: string, v: string | undefined) => {
    const f = entity.fields.find((x) => x.name === field);
    if (f && v !== undefined) setField(state, f, string(v));
  };
  set('QualifiedApiName', described.name);
  set('DeveloperName', developerName(described.name, loc));
  set('Label', described.label ?? described.name);
  set('MasterLabel', described.label ?? described.name);
  set('DurableId', entityId(described.name));
  state.readOnly = true;
  return obj;
}

export const FIELD_DEFINITION = 'FieldDefinition';

export const isFieldLookup = (f: FieldDescribe): boolean => f.referenceTo?.length === 1 && f.referenceTo[0] === FIELD_DEFINITION;

function entityOfRecord(run: OrgRun, d: SObjectDescribe, valueOf: (field: FieldDescribe) => Value): string | undefined {
  for (const f of d.fields) {
    if (!isEntityLookup(f)) continue;
    const v = valueOf(f);
    if (v?.t === 'String') return entityName(run, v.v);
  }
  return undefined;
}

function fieldId(entity: string, field: string): string {
  if (!isCustomObject(entity)) return `${entity}.${field}`;
  return `${entityId(entity)}.${durableId('00N', `${entity}.${field}`)}`;
}

function fieldObject(run: OrgRun, entity: string, field: string): ApexObject | undefined {
  const parent = run.host.sobject(FIELD_DEFINITION);
  const described = run.host.sobject(entity);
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

export function fieldDefinitionValue(run: OrgRun, d: SObjectDescribe, valueOf: (field: FieldDescribe) => Value, raw: string): string | undefined {
  const entity = entityOfRecord(run, d, valueOf);
  return entity && run.host.sobject(entity) && findField(run.host.sobject(entity)!, raw) ? fieldId(run.host.sobject(entity)!.name, findField(run.host.sobject(entity)!, raw)!.name) : undefined;
}

export function fieldRecord(run: OrgRun, d: SObjectDescribe, valueOf: (field: FieldDescribe) => Value, value: Value): StoredRecord | undefined {
  const entity = entityOfRecord(run, d, valueOf);
  if (!entity || value?.t !== 'String') return undefined;
  const field = value.v.includes('.') ? value.v.slice(value.v.indexOf('.') + 1) : value.v;
  const named = run.host.sobject(entity) && [...(run.host.sobject(entity)!.fields)].find((f) => fieldId(entity, f.name) === value.v)?.name;
  const obj = fieldObject(run, entity, named ?? field);
  if (!obj) return undefined;
  const state = sobjectOf(obj)!;
  return { id: value.v, describe: state.describe, deleted: false, fields: new Map(state.fields) };
}

export function entityRecord(run: OrgRun, value: Value, loc: SourceLoc): StoredRecord | undefined {
  if (value?.t !== 'String') return undefined;
  const obj = entityObject(run, value.v, loc);
  if (!obj) return undefined;
  const state = sobjectOf(obj)!;
  return { id: entityId(entityName(run, value.v)!), describe: state.describe, deleted: false, fields: new Map(state.fields) };
}
