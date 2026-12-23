// Interpreter: a value another transaction of a live org made, rebuilt with this run's classes: enum constants by name, user objects by the fields their class declares now (docs/explanation/design/preview.md).

import { NotImplementedError, denotedType, findField, formatType, ref, sobjectOf, sobjectTypeName, type ApexObject, type SObjectState, type Value } from '@napex/plugin-api';
import { isStatic, type UserClass } from '@napex/types';
import { enumConstant, fieldKey, members, type Interpreter } from '../interpreter.ts';
import { apexType, asUserObject, lineage, lookupClass, madeFromSource, nativeBase, nativeClassOfObject, sobjectType } from './typing.ts';
import { enumValues, ready } from './objects.ts';
import { nativeContext } from './context.ts';

/** `types` gets the name of every type the value holds, for the next transaction to load. A value this run cannot hold is a Gap. */
export function adoptValue(rt: Interpreter, v: Value, types: Set<string> = new Set(), seen = new Map<ApexObject, ApexObject>()): Value {
  if (v?.t !== 'Ref') return v;
  const obj = v.v;
  noteTypes(obj.type, types);
  if (denotedType(obj) || sobjectTypeName(obj)) return v;
  const constant = enumConstant(obj);
  if (constant) return ref(constantNow(rt, obj, constant.name));
  const done = seen.get(obj);
  if (done) return ref(done);
  const adopt = (x: Value): Value => adoptValue(rt, x, types, seen);
  const cls = madeFromSource(obj) ? classNow(rt, obj, 'class') : undefined;
  const out: ApexObject = { type: cls ? { name: cls.name, args: [] } : obj.type, fields: new Map() };
  seen.set(obj, out);
  if (cls) adoptFields(rt, cls, obj, asUserObject(rt, cls, out), adopt);
  else for (const [k, x] of obj.fields) out.fields.set(k, adopt(x));
  if (obj.native === undefined) return ref(out);
  const record = sobjectOf(obj);
  const describe = record && describeNow(rt, record);
  const native = cls ? nativeBase(rt, cls) : nativeClassOfObject(rt, obj);
  const hook = rt.natives.lineage(native ?? undefined).find((c) => c.copy)?.copy;
  if (!hook) throw new NotImplementedError(`holding a ${formatType(obj.type)} for another transaction`);
  const copied = hook(nativeContext(rt, rt.here), obj, adopt);
  out.native = describe ? { ...(copied as object), describe } : copied;
  return ref(out);
}

function noteTypes(type: ApexObject['type'], into: Set<string>): void {
  into.add(type.name);
  for (const arg of type.args) noteTypes(arg, into);
}

/** The class an object was made from, as this run has it. */
function classNow(rt: Interpreter, obj: ApexObject, kind: 'class' | 'enum'): UserClass {
  const cls = lookupClass(rt, obj.type.name, undefined);
  if (cls?.decl.typeKind !== kind) throw new NotImplementedError(`a ${obj.type.name} held from another transaction: the ${kind} is not there now`);
  return ready(rt, cls);
}

function constantNow(rt: Interpreter, obj: ApexObject, name: string): ApexObject {
  if (!madeFromSource(obj)) return rt.natives.findClass(obj.type.name)?.enumConstants?.find((c) => enumConstant(c)!.name === name) ?? obj;
  const found = enumValues(rt, classNow(rt, obj, 'enum')).find((c) => enumConstant(c)!.name === name);
  if (!found) throw new NotImplementedError(`the enum constant ${obj.type.name}.${name}, which the enum no longer has`);
  return found;
}

/** The fields the class declares now: a new one is null, a removed one is gone, one whose type no longer takes the value is a Gap. */
function adoptFields(rt: Interpreter, cls: UserClass, from: ApexObject, to: ApexObject, adopt: (v: Value) => Value): void {
  for (const c of lineage(rt, cls)) {
    for (const m of members(c.decl)) {
      if (isStatic(m)) continue;
      const key = fieldKey(to, c, m.name);
      const value = adopt(from.fields.get(key) ?? null);
      if (value !== null && !rt.accepts(formatType(apexType(rt, m.type, c)), value)) throw new NotImplementedError(`${c.name}.${m.name} held from another transaction, whose type changed`);
      to.fields.set(key, value);
    }
  }
}

/** The object's describe in this run; a set field it no longer has, or has with another type, is a Gap. */
function describeNow(rt: Interpreter, record: SObjectState): SObjectState['describe'] {
  const describe = sobjectType(rt, record.describe.name);
  if (!describe) throw new NotImplementedError(`a ${record.describe.name} held from another transaction: the object is gone`);
  if (describe === record.describe) return describe;
  for (const [key, slot] of record.fields) {
    const was = findField(record.describe, key);
    const now = findField(describe, key);
    if (was && was.type !== now?.type) throw new NotImplementedError(`${describe.name}.${slot.name} held from another transaction, whose field changed`);
  }
  return describe;
}
