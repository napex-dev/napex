// Making an object of a native class.

import type * as A from '@napex/apex-parser';
import { type ApexObject, type ApexType, type NativeConstructor, NotImplementedError, type Value, formatType } from '@napex/apex-model';
import { type NativeClass, pickOverload } from '../program/registry.ts';
import { Run } from '../run/run.ts';
import { nested } from './frames.ts';
import { typeOf } from '../operators/literals.ts';
import { takes } from '../program/accepts.ts';

export function newNative(rt: Run, type: ApexType, args: Value[], loc: A.Loc): Exclude<Value, null> {
  const native = rt.program.natives.findClass(type.name);
  const ctor = native && pickOverload(nativeConstructors(rt, native), args, (param, v) => takes(rt.program, param, v));
  if (!ctor) throw new NotImplementedError(`new ${formatType(type)}(${args.map(typeOf).join(', ')})`, loc);
  const obj: ApexObject = { type: type.name === native.name ? type : { ...type, name: native.name }, fields: new Map() };
  nested(rt, () => {
    ctor.impl(rt.context(loc), obj, args);
    return null;
  });
  return { t: 'Ref', v: obj };
}

export function nativeConstructors(rt: Run, native: NativeClass): readonly NativeConstructor[] {
  return rt.program.natives.lineage(native).find((c) => c.constructors.length)?.constructors ?? [];
}
