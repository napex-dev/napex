// Interpreter: accepts — whether a parameter of a written type takes an object, worked out once per world for each type of object.

import { sobjectOf, type ApexObject } from '@napex/plugin-api';
import type { Interpreter } from '../interpreter.ts';
import { erased } from '../registry.ts';
import { typeNames } from './classes.ts';
import { infoIn, type ClassInfo } from './world.ts';

export function acceptsObject(rt: Interpreter, param: string, obj: ApexObject): boolean {
  const info = obj.user === undefined ? undefined : infoIn(rt.world, obj);
  if (info) {
    let takes = info.acceptedBy.get(param);
    if (takes === undefined) info.acceptedBy.set(param, (takes = acceptsClass(rt, erased(param), info)));
    return takes;
  }
  const { nativeAccepted, sobjectAccepted } = rt.world;
  const record = sobjectOf(obj) !== undefined;
  const byParam = record ? sobjectAccepted : nativeAccepted;
  let known = byParam.get(param);
  if (!known) byParam.set(param, (known = new Map()));
  let takes = known.get(obj.type.name);
  if (takes === undefined) known.set(obj.type.name, (takes = acceptsNative(rt, erased(param), record ? 'SObject' : obj.type.name, obj.type.name.toLowerCase())));
  return takes;
}

function acceptsClass(rt: Interpreter, p: string, info: ClassInfo): boolean {
  if (p === 'object') return true;
  const names = typeNames(rt, info.cls);
  if (names.has(p)) return true;
  // A namespace-qualified parameter type (`btcdev.Async.FailureContext`): the class it names.
  const named = p.includes('.') ? rt.world.classes.get(p) : undefined;
  if (!named && p.includes('.')) rt.world.missed.add(p);
  return !!named && names.has(named.name.toLowerCase());
}

/** `native`: the native class whose methods the object has. `own`: its type's name, lowercase. */
function acceptsNative(rt: Interpreter, p: string, native: string, own: string): boolean {
  // A parameter written `Location` is the class; the object of that name is `Schema.Location` (case types/194).
  if (own === p && !rt.natives.hidesObject(p)) return true;
  if (p === 'object') return true;
  if (p.startsWith('schema.') && [own, 'object'].includes(p.slice('schema.'.length))) return true;
  // A package's code names its own objects bare (`Log__c`); the value is the object the org names `ns__Log__c`.
  return (p.includes('__') && own.endsWith(`__${p}`)) || rt.natives.typeNames(rt.natives.findClass(native)).has(p);
}
