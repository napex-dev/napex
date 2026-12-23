// Interpreter: places — a member of a value or of a native class, found by name: how to read it and write it.

import type * as A from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  ref,
  typeNameOf,
  fieldApexType,
  isStored,
  findChildRelationship,
  findField,
  isEventId,
  findRelationship,
  checkedId,
  readFieldAsSource,
  readParent,
  relationshipType,
  setField,
  setParent,
  sobjectOf,
  type FieldDescribe,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import type { NativeClass } from '../registry.ts';
import { type Place, Interpreter, enumConstant, anyType } from '../interpreter.ts';
import { classOf } from './classes.ts';
import { convert } from './convert.ts';
import { instanceMember, storageKey } from './names.ts';
import { readProperty, writeProperty } from './properties.ts';
import { nested } from './calls.ts';
import { nativeContext } from './context.ts';

/** `Trigger.new`, `TriggerOperation.BEFORE_INSERT`: a native class's static property or enum constant. Read-only. */
export function nativeStaticPlace(rt: Interpreter, native: NativeClass, name: string, loc: A.Loc): Place {
  const key = name.toLowerCase();
  const readOnly = () => {
    throw new NotImplementedError(`assigning ${native.name}.${name}`, loc);
  };
  const prop = native.properties.get(key);
  if (prop) {
    const write = prop.set;
    return {
      type: anyType(loc),
      get: () => nested(rt, () => prop.get(nativeContext(rt, loc))),
      set: write ? (v) => void nested(rt, () => (write(nativeContext(rt, loc), v), null)) : readOnly,
    };
  }
  const constant = native.enumConstants?.find((c) => enumConstant(c)!.name.toLowerCase() === key);
  if (constant) return { type: { name: native.name, args: [], loc }, get: () => ref(constant), set: readOnly };
  const found = native.staticLookup?.(nativeContext(rt, loc), name);
  if (found) return { type: { name: found.type, args: [], loc }, get: () => found.value, set: readOnly };
  throw new NotImplementedError(`static member '${native.name}.${name}'`, loc);
}

/** `obj.name` on a value. */
export function memberPlace(rt: Interpreter, value: Exclude<Value, null>, name: string, loc: A.Loc): Place {
  // `[SELECT Name FROM Account].Name`: a field of the query's one row (cases triggers/003, 014).
  if (value.t === 'Ref' && value.v.queryResult) value = convert(rt, value, 'SObject')!;
  if (value.t === 'Ref') {
    const obj = value.v;
    const s = sobjectOf(obj);
    if (s) return sobjectPlace(rt, s, name, loc);
    const cls = classOf(rt, obj);
    const member = cls && instanceMember(rt, cls, name.toLowerCase());
    if (member) {
      const { owner, decl } = member;
      if (decl.kind === 'Property') return { type: decl.type, get: () => readProperty(rt, decl, owner, obj), set: (v) => writeProperty(rt, decl, owner, obj, v) };
      const key = storageKey(member, obj.type.name);
      return { type: decl.type, get: () => obj.fields.get(key) ?? null, set: (v) => void obj.fields.set(key, v) };
    }
    // A public field of a native class (`Database.DmlOptions.optAllOrNone`).
    const native = rt.natives.findClass(obj.type.name);
    const field = native?.fields.get(name.toLowerCase());
    if (field) {
      const hidden = native?.writeOnlyFields?.has(name.toLowerCase());
      return { type: { name: field.type, args: [], loc }, get: () => (hidden ? null : (obj.fields.get(field.name) ?? null)), set: (v) => void obj.fields.set(field.name, convert(rt, v, field.type)) };
    }
    // A read-only property (`location.latitude`); the checker refuses an assignment (case sobjects/185).
    const getter = rt.natives.lineage(native).find((c) => c.getters?.has(name.toLowerCase()))?.getters?.get(name.toLowerCase());
    if (getter) {
      const refuse = () => {
        throw new NotImplementedError(`assigning ${name} on ${typeNameOf(value)}`, loc);
      };
      return { type: { name: getter.type, args: [], loc }, get: () => getter.get(obj), set: refuse };
    }
    // A member named by data (`SObjectType.Account.fields.Name`).
    const found = native?.memberLookup?.(nativeContext(rt, loc), obj, name);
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

/** `record.Field = value` as Apex source assigns it. */
export function writeField(s: SObjectState, field: FieldDescribe, v: Value): void {
  // A change event's header cannot be assigned after construction (case tests/Tst_ChangeEventHeader). A field only an insert may set refuses
  // a change on a record a query returned, or one with an Id (cases dml/128, tests/Tst_Reparent).
  if (field.type === 'complexvalue' || (field.createable && !field.updateable && (s.queried || isStored(s)))) {
    throw new ApexException('System.SObjectException', `Field is not writeable: ${s.describe.name}.${field.name}`);
  }
  // An Id must be one of this object's (case dml/029).
  setField(s, field, field.type === 'id' ? checkedId(s.describe, v) : v);
}

/**
 * A field of an SObject, or a parent record by relationship name. The type
 * checker reports names the object does not have; one that reaches the
 * runtime is a gap (a partial describe).
 */
export function sobjectPlace(rt: Interpreter, s: SObjectState, name: string, loc: A.Loc): Place {
  const field = findField(s.describe, name);
  if (field) return { type: { name: fieldApexType(field), args: [], loc }, get: () => readFieldAsSource(s, field), set: (v) => writeField(s, field, v) };
  if (isEventId(s.describe, name)) {
    const refuse = () => {
      throw new ApexException('System.SObjectException', 'Invalid field Id');
    };
    // Before publishing the event reads null; once it has its key, reading throws as writing does (cases events/006, 007).
    return { type: { name: 'Id', args: [], loc }, get: () => (s.eventId === undefined ? null : refuse()), set: refuse };
  }
  const lookup = findRelationship(s.describe, name);
  if (lookup) {
    return { type: { name: relationshipType(lookup), args: [], loc }, parent: true, get: () => readParent(s, lookup), set: (v) => setParent(s, lookup, v) };
  }
  const child = findChildRelationship(s.describe, name);
  if (child) {
    // `acc.Contacts`: the records a subquery fetched (case soql/009).
    const key = (child.relationshipName ?? name).toLowerCase();
    const get = () => {
      const slot = s.children.get(key);
      // A relationship no query fetched reads as an empty list, on a record in memory and on a queried one; getSObjects refuses or reads null (cases soql/144, soql/138).
      if (!slot) return nativeContext(rt, loc).construct({ name: 'List', args: [{ name: child.childSObject, args: [] }] }, []);
      if (s.incompleteChildren?.has(key)) throw new ApexException('System.QueryException', 'Aggregate query has too many rows for direct assignment, use FOR loop');
      return slot.value;
    };
    const set = () => {
      throw new NotImplementedError(`assigning child relationship '${name}'`, loc);
    };
    return { type: { name: 'List', args: [{ name: child.childSObject, args: [], loc }], loc }, get, set };
  }
  throw new NotImplementedError(`field '${name}' on ${s.describe.name}, which the schema does not list`, loc);
}
