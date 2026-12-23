// Interpreter: objects — readying a class (static initialization), enums, objects of native classes, deep copy, user fields.

import type * as A from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  boolean,
  denotedType,
  formatType,
  integer,
  ref,
  string,
  typeNameOf,
  sobjectTypeName,
  type ApexObject,
  type ApexType,
  type NativeConstructor,
  type UserField,
  type Value,
} from '@napex/plugin-api';
import { pickOverload, type NativeClass } from '../registry.ts';
import { isStatic, type UserClass } from '@napex/types';
import { type EnumConstant, Interpreter, members, enumConstant, typeOf } from '../interpreter.ts';
import { convert } from './convert.ts';
import { equals } from './operators.ts';
import { lineage, nativeBase, nativeClassOfObject, classOf, asUserObject } from './classes.ts';
import { storageKey } from './names.ts';
import { readProperty, writeProperty } from './properties.ts';
import { apexType } from './typing.ts';
import { callMethod, nested } from './calls.ts';
import { nativeContext } from './context.ts';
import { runInitializers } from './construct.ts';
import { stubCopy } from './stubs.ts';

/** Fails loudly on members we cannot run, then runs static initialization once, superclasses first. */
export function ready(rt: Interpreter, cls: UserClass): UserClass {
  if (rt.readied.has(cls)) return cls;
  const line = lineage(rt, cls);
  for (let i = line.length - 1; i >= 0; i--) {
    const c = line[i]!;
    const [gap] = c.decl.unsupported;
    if (gap) throw new NotImplementedError(`${gap.feature} in class ${c.name}`, gap.loc);
    statics(rt, c);
  }
  rt.readied.add(cls);
  return cls;
}

/** The storage keys of the instance fields and properties, in the order objects hold them: the class's own, then each superclass's. */
export function fieldKeysOf(rt: Interpreter, cls: UserClass): readonly string[] {
  const info = rt.world.info(cls);
  return (info.fieldKeys ??= lineage(rt, cls).flatMap((owner) =>
    members(owner.decl)
      .filter((m) => !isStatic(m))
      .map((decl) => storageKey({ owner, decl }, cls.name)),
  ));
}

export function enumValues(rt: Interpreter, cls: UserClass): ApexObject[] {
  let values = rt.enumStore.get(cls);
  if (!values) {
    values = cls.decl.enumConstants.map(({ name }, ordinal) => {
      const native: EnumConstant = { name, ordinal };
      return asUserObject(rt, cls, { type: { name: cls.name, args: [] }, fields: new Map(), native });
    });
    rt.enumStore.set(cls, values);
  }
  return values;
}

/** Static methods every enum has. */
export function enumStatic(rt: Interpreter, cls: UserClass, name: string, args: Value[], loc: A.Loc): Value {
  return constantsStatic(rt, cls.name, enumValues(rt, cls), name, args, loc);
}

/** `values()` and `valueOf` of a native enum (case core/031), as a user enum has them. */
export function nativeEnumStatic(rt: Interpreter, native: NativeClass, constants: ApexObject[], name: string, args: Value[], loc: A.Loc): Value {
  return constantsStatic(rt, native.name, constants, name, args, loc);
}

function constantsStatic(rt: Interpreter, type: string, constants: ApexObject[], name: string, args: Value[], loc: A.Loc): Value {
  const key = name.toLowerCase();
  if (key === 'values' && !args.length) {
    const list = newNative(rt, { name: 'List', args: [{ name: type, args: [] }] }, [], loc);
    for (const c of constants) callMethod(rt, list, 'add', [ref(c)], loc);
    return list;
  }
  if (key === 'valueof' && args.length === 1 && args[0]?.t === 'String') {
    const wanted = args[0].v;
    // Case-insensitive (case inherit/021).
    const found = constants.find((c) => enumConstant(c)!.name.toLowerCase() === wanted.toLowerCase());
    if (!found) throw new ApexException('System.NoSuchElementException', `No enum value found called ${wanted}`);
    return ref(found);
  }
  throw new NotImplementedError(`${type}.${name}(${args.map(typeOf).join(', ')})`, loc);
}

/** Instance methods every enum constant has. */
export function enumMethod(rt: Interpreter, constant: EnumConstant, self: Exclude<Value, null>, name: string, args: Value[], loc: A.Loc): Value {
  const key = name.toLowerCase();
  if (key === 'name' && !args.length) return string(constant.name);
  if (key === 'tostring' && !args.length) return string(constant.name);
  if (key === 'ordinal' && !args.length) return integer(constant.ordinal);
  if (key === 'equals' && args.length === 1) return boolean(equals(rt, self, args[0]!));
  throw new NotImplementedError(`${typeNameOf(self)}.${name}(${args.map(typeOf).join(', ')})`, loc);
}

/** Static storage, created (and static initializers run) on first use. */
export function statics(rt: Interpreter, cls: UserClass): Map<string, Value> {
  const existing = rt.staticStore.get(cls);
  if (existing) return existing;
  const held = new Map<string, Value>();
  rt.staticStore.set(cls, held);
  const info = rt.world.info(cls);
  for (const name of (info.staticNames ??= members(cls.decl).filter(isStatic).map((m) => m.name))) held.set(name, null);
  // The org names the frame of static field initializers and static blocks after the class itself (case exceptions/046).
  if (cls.decl.initializers.some((i) => i.static)) nested(rt, () => (runInitializers(rt, cls, undefined), null), `Class.${cls.name}`, cls);
  return held;
}

/** Creates an object of a native class through one of its constructors. */
export function newNative(rt: Interpreter, type: ApexType, args: Value[], loc: A.Loc): Exclude<Value, null> {
  const native = rt.natives.findClass(type.name);
  const ctor = native && pickOverload(nativeConstructors(rt, native), args, rt.accepts);
  if (!ctor) throw new NotImplementedError(`new ${formatType(type)}(${args.map(typeOf).join(', ')})`, loc);
  const obj: ApexObject = { type: type.name === native.name ? type : { ...type, name: native.name }, fields: new Map() };
  nested(rt, () => {
    ctor.impl(nativeContext(rt, loc), obj, args);
    return null;
  });
  return { t: 'Ref', v: obj };
}

/** A native class's constructors, or those of its nearest native superclass that declares any (`new ListException('x')`, case exceptions/023). */
export function nativeConstructors(rt: Interpreter, native: NativeClass): NativeConstructor[] {
  return rt.natives.lineage(native).find((c) => c.constructors.length)?.constructors ?? [];
}

/**
 * A value as an async job gets it, serialized and read back: objects copied
 * all the way down, an object reached twice copied once. Enum constants,
 * Types and SObjectTypes are values, not copied.
 */
export function copy(rt: Interpreter, v: Value, seen = new Map<ApexObject, ApexObject>()): Value {
  if (v?.t !== 'Ref') return v;
  const obj = v.v;
  if (enumConstant(obj) || denotedType(obj) || sobjectTypeName(obj)) return v;
  const done = seen.get(obj);
  if (done) return ref(done);
  const out: ApexObject = { type: obj.type, fields: new Map() };
  const cls = classOf(rt, obj);
  if (cls) asUserObject(rt, cls, out);
  seen.set(obj, out);
  for (const [k, x] of obj.fields) out.fields.set(k, copy(rt, x, seen));
  const stub = stubCopy(obj, (x) => copy(rt, x, seen));
  if (stub) out.native = stub;
  else if (obj.native !== undefined) {
    const native = cls ? nativeBase(rt, cls) : nativeClassOfObject(rt, obj);
    const hook = rt.natives.lineage(native ?? undefined).find((c) => c.copy)?.copy;
    if (!hook) throw new NotImplementedError(`a copy of a ${formatType(obj.type)} for an async job`, rt.here);
    out.native = hook(nativeContext(rt, rt.here), obj, (x) => copy(rt, x, seen));
  }
  return ref(out);
}

export function userFields(rt: Interpreter, obj: ApexObject): UserField[] | null {
  const cls = classOf(rt, obj);
  if (!cls) return null;
  const out: UserField[] = [];
  for (const c of [...lineage(rt, cls)].reverse()) {
    for (const m of members(c.decl)) {
      if (isStatic(m)) continue;
      const key = storageKey({ owner: c, decl: m }, obj.type.name);
      const type = apexType(rt, m.type, c);
      out.push({
        name: m.name,
        declaredBy: c.name,
        type,
        transient: m.modifiers.some((x) => x.toLowerCase() === 'transient'),
        global: m.modifiers.some((x) => x.toLowerCase() === 'global'),
        ...(m.annotations.some((a) => a.name.toLowerCase() === 'auraenabled') && { auraEnabled: true as const }),
        get: () => (m.kind === 'Property' ? readProperty(rt, m, c, obj) : (obj.fields.get(key) ?? null)),
        // JSON accepts computed properties in the payload without invoking a missing setter (json/029).
        set: (v) => {
          if (m.kind !== 'Property') obj.fields.set(key, convert(rt, v, formatType(type)));
          else if (m.setter) writeProperty(rt, m, c, obj, convert(rt, v, formatType(type)));
        },
      });
    }
  }
  return out;
}
