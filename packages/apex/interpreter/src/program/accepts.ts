// Interpreter: accepts — whether a parameter of a written type takes an object, worked out once per world for each type of object.

import { sobjectOf, type ApexObject, type Value } from '@napex/apex-model';
import { erased, accepts } from './registry.ts';
import { typeNames } from './classes.ts';
import { infoIn, type ClassInfo } from './world.ts';
import { Program } from './program.ts';

function acceptsObject(program: Program, param: string, obj: ApexObject): boolean {
  const info = obj.user === undefined ? undefined : infoIn(program.world, obj);
  if (info) {
    let takes = info.acceptedBy.get(param);
    if (takes === undefined) info.acceptedBy.set(param, (takes = acceptsClass(program, erased(param), info)));
    return takes;
  }
  const { nativeAccepted, sobjectAccepted } = program.world;
  const record = sobjectOf(obj) !== undefined;
  const byParam = record ? sobjectAccepted : nativeAccepted;
  let known = byParam.get(param);
  if (!known) byParam.set(param, (known = new Map()));
  let takes = known.get(obj.type.name);
  if (takes === undefined) known.set(obj.type.name, (takes = acceptsNative(program, erased(param), record ? 'SObject' : obj.type.name, obj.type.name.toLowerCase())));
  return takes;
}

function acceptsClass(program: Program, p: string, info: ClassInfo): boolean {
  if (p === 'object') return true;
  const names = typeNames(program, info.cls);
  if (names.has(p)) return true;
  const named = p.includes('.') ? program.world.table.lookup(p, undefined) : undefined;
  return !!named && names.has(named.name.toLowerCase());
}

function acceptsNative(program: Program, p: string, native: string, own: string): boolean {
  if (own === p && !program.natives.hidesObject(p)) return true;
  if (p === 'object') return true;
  if (p.startsWith('schema.') && [own, 'object'].includes(p.slice('schema.'.length))) return true;
  return (p.includes('__') && own.endsWith(`__${p}`)) || program.natives.typeNames(program.natives.findClass(native)).has(p);
}

export const takes = (program: Program, param: string, v: Value): boolean => (v === null || v.t !== 'Ref' ? accepts(param, v) : acceptsObject(program, param, v.v));
