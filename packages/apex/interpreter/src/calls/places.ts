// Interpreter: places — a member of a value or of a native class, found by name: how to read it and write it.

import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, ref, typeNameOf, fieldApexType, isStored, findChildRelationship, findField, isEventId, findRelationship, isReadOnlyYetSettable, oldCodeSets, checkedId, readFieldAsSource, readParent, relationshipType, setField, setParent, sobjectOf, type FieldDescribe, type SObjectState, type Value, type SObjectDescribe, sobjectFieldValue, sobjectTypeValue, enumConstant } from '@napex/apex-model';
import type { NativeClass } from '../program/registry.ts';
import { anyType } from '../program/type-names.ts';
import { classOf } from '../program/classes.ts';
import { convert } from '../types/convert.ts';
import { instanceMember, storageKey } from '../program/names.ts';
import { readProperty, writeProperty } from './members.ts';
import { nested } from './frames.ts';

export function sobjectTypeMember(rt: Run, sobject: SObjectDescribe, name: string, loc: A.Loc): { type: string; value: Value } {
  const key = name.toLowerCase();
  const field = findField(sobject, name);
  if (field) return { type: 'Schema.SObjectField', value: sobjectFieldValue(sobject.name, field.name) };
  const fields = key === 'fields' ? rt.program.natives.findClass('SObjectType')?.staticLookup?.(rt.context(loc), `${sobject.name}.fields`) : undefined;
  if (fields) return fields;
  if (key !== 'sobjecttype') throw new NotImplementedError(`static member '${sobject.name}.${name}'`, loc);
  return { type: 'Schema.SObjectType', value: sobjectTypeValue(sobject.name) };
}

export interface Place {
  type: A.TypeRef;
  get(): Value;
  set(v: Value): void;
  parent?: true;
}

export function nativeStaticPlace(rt: Run, native: NativeClass, name: string, loc: A.Loc): Place {
  const key = name.toLowerCase();
  const readOnly = () => {
    throw new NotImplementedError(`assigning ${native.name}.${name}`, loc);
  };
  const prop = native.properties.get(key);
  if (prop) {
    const write = prop.set;
    return {
      type: anyType(loc),
      get: () => nested(rt, () => prop.get(rt.context(loc))),
      set: write ? (v) => void nested(rt, () => (write(rt.context(loc), v), null)) : readOnly,
    };
  }
  const constant = native.enumConstants?.find((c) => enumConstant(c)!.name.toLowerCase() === key);
  if (constant) return { type: { name: native.name, args: [], loc }, get: () => ref(constant), set: readOnly };
  const found = native.staticLookup?.(rt.context(loc), name);
  if (found) return { type: { name: found.type, args: [], loc }, get: () => found.value, set: readOnly };
  throw new NotImplementedError(`static member '${native.name}.${name}'`, loc);
}

export function memberPlace(rt: Run, value: Exclude<Value, null>, name: string, loc: A.Loc): Place {
  if (value.t === 'Ref' && value.v.queryResult) value = convert(rt.program, value, 'SObject')!;
  if (value.t === 'Ref') {
    const obj = value.v;
    const s = sobjectOf(obj);
    if (s) return sobjectPlace(rt, s, name, loc);
    const cls = classOf(rt.program, obj);
    const member = cls && instanceMember(rt.program, cls, name.toLowerCase());
    if (member) {
      const { owner, decl } = member;
      if (decl.kind === 'Property') return { type: decl.type, get: () => readProperty(rt, decl, owner, obj), set: (v) => writeProperty(rt, decl, owner, obj, v) };
      const key = storageKey(member, obj.type.name);
      return { type: decl.type, get: () => obj.fields.get(key) ?? null, set: (v) => void obj.fields.set(key, v) };
    }
    const native = rt.program.natives.findClass(obj.type.name);
    const field = native?.fields.get(name.toLowerCase());
    if (field) {
      const hidden = native?.writeOnlyFields?.has(name.toLowerCase());
      return { type: { name: field.type, args: [], loc }, get: () => (hidden ? null : (obj.fields.get(field.name) ?? null)), set: (v) => {
        const given = convert(rt.program, v, field.type);
        obj.fields.set(field.name, native?.written ? native.written(rt.context(loc), obj, field.name, given) : given);
      } };
    }
    const getter = rt.program.natives.lineage(native).find((c) => c.getters?.has(name.toLowerCase()))?.getters?.get(name.toLowerCase());
    if (getter) {
      const refuse = () => {
        throw new NotImplementedError(`assigning ${name} on ${typeNameOf(value)}`, loc);
      };
      return { type: { name: getter.type, args: [], loc }, get: () => getter.get(obj, rt.context(loc)), set: refuse };
    }
    const found = native?.memberLookup?.(rt.context(loc), obj, name);
    if (found) {
      const v = found.value;
      const refuse = () => {
        throw new NotImplementedError(`assigning ${name} on ${typeNameOf(value)}`, loc);
      };
      return { type: { name: found.type, args: [], loc }, get: () => v, set: refuse };
    }
  }
  throw new NotImplementedError(`field '${name}' on ${typeNameOf(value)}`, loc);
}

export function writeField(rt: Run, loc: A.Loc, s: SObjectState, field: FieldDescribe, v: Value): void {
  const hidden = isReadOnlyYetSettable(field, s.describe) && !oldCodeSets(rt.context(loc), s.describe, field);
  if (hidden || field.type === 'complexvalue' || (field.createable && !field.updateable && isStored(s))) {
    throw new ApexException('System.SObjectException', `Field is not writeable: ${s.describe.name}.${field.name}`);
  }
  setField(s, field, field.type === 'id' ? checkedId(s.describe, v) : v);
}

function sobjectPlace(rt: Run, s: SObjectState, name: string, loc: A.Loc): Place {
  const field = findField(s.describe, name);
  if (field) return { type: { name: fieldApexType(field), args: [], loc }, get: () => readFieldAsSource(s, field), set: (v) => writeField(rt, loc, s, field, v) };
  if (isEventId(s.describe, name)) {
    const refuse = () => {
      throw new ApexException('System.SObjectException', 'Invalid field Id');
    };
    return { type: { name: 'Id', args: [], loc }, get: () => (s.eventId === undefined ? null : refuse()), set: refuse };
  }
  const lookup = findRelationship(s.describe, name);
  if (lookup) {
    return { type: { name: relationshipType(lookup), args: [], loc }, parent: true, get: () => readParent(s, lookup), set: (v) => setParent(s, lookup, v) };
  }
  const child = findChildRelationship(s.describe, name);
  if (child) {
    const key = (child.relationshipName ?? name).toLowerCase();
    const get = () => {
      const slot = s.children.get(key);
      if (!slot) return rt.context(loc).construct({ name: 'List', args: [{ name: child.childSObject, args: [] }] }, []);
      if (s.incompleteChildren?.has(key)) throw new ApexException('System.QueryException', 'Aggregate query has too many rows for direct assignment, use FOR loop');
      return slot.value;
    };
    const set = () => {
      throw new NotImplementedError(`assigning child relationship '${name}'`, loc);
    };
    return { type: { name: 'List', args: [{ name: child.childSObject, args: [], loc }], loc }, get, set };
  }
  throw new NotImplementedError(`field '${name}' on ${s.describe.name}, which the schema does not list`, loc, 'project-data');
}
