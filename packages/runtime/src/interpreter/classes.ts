// Interpreter: classes — looking a class up by name, its superclasses, native base and the types its objects have; each worked out once per world.

import { NotImplementedError, sobjectOf, type ApexObject, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { loadedClass, namespaceOf, type UserClass } from '@napex/types';
import type { Interpreter } from '../interpreter.ts';
import type { NativeClass } from '../registry.ts';
import { infoIn } from './world.ts';

/**
 * Resolves a type name as seen from code in `from`: enclosing classes and
 * their inner types (inherited ones included), then script, then loaded classes.
 */
export function lookupClass(rt: Interpreter, name: string, from: UserClass | undefined): UserClass | undefined {
  // From no class: a script, or the platform asking for a class by a name it was given, which only this run's classes answer.
  if (!from) return rt.world.scriptClasses.get(name.toLowerCase()) ?? rt.classes.get(name.toLowerCase());
  const known = rt.world.info(from).lookups;
  let found = known.get(name);
  if (found === undefined) known.set(name, (found = resolveClass(rt, name.toLowerCase(), from) ?? null));
  return found ?? undefined;
}

function resolveClass(rt: Interpreter, key: string, from: UserClass): UserClass | undefined {
  for (let c: UserClass | undefined = from; c; c = c.outer) {
    if (c.name.toLowerCase() === key || c.decl.name.toLowerCase() === key) return c;
    for (const s of lineage(rt, c)) {
      const inner = s.inner.get(key);
      if (inner) return inner;
    }
  }
  const { scriptClasses, classes, missed } = rt.world;
  const declared = scriptClasses.get(key);
  if (declared) return declared;
  // A package's own class of the name is looked for first (types/namespaced.ts).
  const ns = namespaceOf(from);
  if (ns && !classes.has(`${ns}.${key}`.toLowerCase())) missed.add(`${ns}.${key}`.toLowerCase());
  if (!classes.has(key)) missed.add(key);
  return loadedClass(classes, key, from);
}

/** The class itself, then its superclasses, nearest first. */
export function lineage(rt: Interpreter, cls: UserClass): readonly UserClass[] {
  const info = rt.world.info(cls);
  if (info.lineage) return info.lineage;
  const out: UserClass[] = [];
  for (let c: UserClass | undefined = cls; c; c = superOf(rt, c)) {
    if (out.includes(c)) throw new NotImplementedError(`cyclic inheritance through ${c.name}`, c.decl.loc);
    out.push(c);
  }
  return (info.lineage = out);
}

export function superOf(rt: Interpreter, cls: UserClass): UserClass | undefined {
  const info = rt.world.info(cls);
  if (info.superclass === undefined) {
    const ext = cls.decl.extends;
    const found = ext ? lookupClass(rt, ext.name, cls.outer) : undefined;
    if (ext && !found && !rt.natives.findClass(ext.name)) throw new NotImplementedError(`superclass ${ext.name} of ${cls.name}`, ext.loc);
    info.superclass = found ?? null;
  }
  return info.superclass ?? undefined;
}

/** The native class at the top of a user class's lineage, as `Exception` for `class E extends Exception`. */
export function nativeBase(rt: Interpreter, cls: UserClass): NativeClass | undefined {
  const info = rt.world.info(cls);
  if (info.nativeBase === undefined) {
    const top = lineage(rt, cls).at(-1)!;
    // A fake extends its package stub implicitly (docs/explanation/design/project.md).
    const ext = top.decl.extends ?? top.stub;
    const native = ext ? rt.natives.findClass(ext.name) : undefined;
    if (ext && !native?.extensible) throw new NotImplementedError(`extending native class ${ext.name}`, ext.loc);
    info.nativeBase = native ?? null;
  }
  return info.nativeBase ?? undefined;
}

/** The native class whose methods a value has: its own, or the native base of its user class. */
export function nativeClassOf(rt: Interpreter, v: Exclude<Value, null>): NativeClass | undefined {
  if (v.t !== 'Ref') return rt.natives.findClass(v.t);
  const cls = classOf(rt, v.v);
  return cls ? nativeBase(rt, cls) : nativeClassOfObject(rt, v.v);
}

/** The native class of an object that is no user object: SObjects are all of class `SObject`. */
export function nativeClassOfObject(rt: Interpreter, obj: ApexObject): NativeClass | undefined {
  return rt.natives.findClass(sobjectOf(obj) ? 'SObject' : obj.type.name);
}

/** Every type a class's instances are assignable to, lowercase, by simple and qualified name. */
export function typeNames(rt: Interpreter, cls: UserClass): ReadonlySet<string> {
  const info = rt.world.info(cls);
  if (info.typeNames) return info.typeNames;
  const names = new Set<string>(['object', ...rt.natives.typeNames(nativeBase(rt, cls))]);
  const visit = (c: UserClass) => {
    if (names.has(c.name.toLowerCase())) return;
    names.add(c.name.toLowerCase());
    names.add(c.decl.name.toLowerCase());
    for (const i of c.decl.implements) {
      const iface = lookupClass(rt, i.name, c.outer ?? c);
      if (iface) {
        visit(iface);
        continue;
      }
      // A system interface, such as Queueable or Database.Batchable (docs/explanation/design/tests.md).
      const native = rt.natives.findClass(i.name);
      if (!native) throw new NotImplementedError(`interface ${i.name} of ${c.name}`, i.loc);
      for (const n of rt.natives.typeNames(native)) names.add(n);
    }
  };
  for (const c of lineage(rt, cls)) visit(c);
  return (info.typeNames = names);
}

/** The source class an object was made from; undefined for a native object. */
export function classOf(rt: Interpreter, obj: ApexObject): UserClass | undefined {
  return obj.user === undefined ? undefined : infoIn(rt.world, obj)?.cls;
}

/** Whether an object was made from a source class. A native object whose class shares a name with a source class (`System.Request`) was not. */
export const madeFromSource = (obj: ApexObject): boolean => obj.user !== undefined;

/** Marks an object as made from the source class. */
export function asUserObject(rt: Interpreter, cls: UserClass, obj: ApexObject): ApexObject {
  obj.user = rt.world.info(cls);
  return obj;
}

/** An SObject type by written name (`Account`, `Schema.Account`), from the mirror. */
export function sobjectType(rt: Interpreter, name: string, opts?: { describing?: true }): SObjectDescribe | undefined {
  return rt.schema?.sobject(/^schema\./i.test(name) ? name.slice('schema.'.length) : name, opts);
}
