// Interpreter: objects — readying a class (static initialization), enums, objects of native classes, deep copy, user fields.

import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, denotedType, formatType, ref, sobjectTypeName, type ApexObject, type UserField, type Value } from '@napex/apex-model';
import type { NativeClass } from '../program/registry.ts';
import { isStatic, type UserClass } from '@napex/apex-type-checker';
import { enumConstant, typeOf } from '../operators/literals.ts';
import { convert } from '../types/convert.ts';
import { lineage, nativeBase, nativeClassOfObject, classOf, asUserObject } from '../program/classes.ts';
import { storageKey } from '../program/names.ts';
import { readProperty, writeProperty, enumValues } from './members.ts';
import { apexType } from '../types/typing.ts';
import { callMethod } from './calls.ts';
import { stubCopy } from './stubs.ts';
import { newNative } from './native-objects.ts';
import { members } from '../program/declarations.ts';

export function enumStatic(rt: Run, cls: UserClass, name: string, args: Value[], loc: A.Loc): Value {
  return constantsStatic(rt, cls.name, enumValues(rt, cls), name, args, loc);
}

export function nativeEnumStatic(rt: Run, native: NativeClass, constants: readonly ApexObject[], name: string, args: Value[], loc: A.Loc): Value {
  return constantsStatic(rt, native.name, constants, name, args, loc);
}

function constantsStatic(rt: Run, type: string, constants: readonly ApexObject[], name: string, args: Value[], loc: A.Loc): Value {
  const key = name.toLowerCase();
  if (key === 'values' && !args.length) {
    const list = newNative(rt, { name: 'List', args: [{ name: type, args: [] }] }, [], loc);
    for (const c of constants) callMethod(rt, list, 'add', [ref(c)], loc);
    return list;
  }
  if (key === 'valueof' && args.length === 1 && args[0]?.t === 'String') {
    const wanted = args[0].v;
    const found = constants.find((c) => enumConstant(c)!.name.toLowerCase() === wanted.toLowerCase());
    if (!found) throw new ApexException('System.NoSuchElementException', `No enum value found called ${wanted}`);
    return ref(found);
  }
  throw new NotImplementedError(`${type}.${name}(${args.map(typeOf).join(', ')})`, loc);
}

export function copy(rt: Run, v: Value, seen = new Map<ApexObject, ApexObject>()): Value {
  if (v?.t !== 'Ref') return v;
  const obj = v.v;
  if (enumConstant(obj) || denotedType(obj) || sobjectTypeName(obj)) return v;
  const done = seen.get(obj);
  if (done) return ref(done);
  const out: ApexObject = { type: obj.type, fields: new Map() };
  const cls = classOf(rt.program, obj);
  if (cls) asUserObject(rt.program, cls, out);
  seen.set(obj, out);
  for (const [k, x] of obj.fields) out.fields.set(k, copy(rt, x, seen));
  const stub = stubCopy(obj, (x) => copy(rt, x, seen));
  if (stub) out.native = stub;
  else if (obj.native !== undefined) {
    const native = cls ? nativeBase(rt.program, cls) : nativeClassOfObject(rt.program, obj);
    const hook = rt.program.natives.lineage(native ?? undefined).find((c) => c.copy)?.copy;
    if (!hook) throw new NotImplementedError(`a copy of a ${formatType(obj.type)} for an async job`, rt.here);
    out.native = hook(rt.context(rt.here), obj, (x) => copy(rt, x, seen));
  }
  return ref(out);
}

export function userFields(rt: Run, obj: ApexObject): UserField[] | null {
  const cls = classOf(rt.program, obj);
  if (!cls) return null;
  const out: UserField[] = [];
  for (const c of [...lineage(rt.program, cls)].reverse()) {
    for (const m of members(c.decl)) {
      if (isStatic(m)) continue;
      const key = storageKey({ owner: c, decl: m }, obj.type.name);
      const type = apexType(rt.program, m.type, c);
      out.push({
        name: m.name,
        declaredBy: c.name,
        type,
        transient: m.modifiers.some((x) => x.toLowerCase() === 'transient'),
        global: m.modifiers.some((x) => x.toLowerCase() === 'global'),
        ...(m.annotations.some((a) => a.name.toLowerCase() === 'auraenabled') && { auraEnabled: true as const }),
        ...(m.kind === 'Property' && { property: true as const }),
        get: () => (m.kind === 'Property' ? readProperty(rt, m, c, obj, true) : (obj.fields.get(key) ?? null)),
        set: (v) => {
          if (m.kind !== 'Property') obj.fields.set(key, convert(rt.program, v, formatType(type)));
          else if (m.setter) writeProperty(rt, m, c, obj, convert(rt.program, v, formatType(type)), true);
        },
      });
    }
  }
  return out;
}
