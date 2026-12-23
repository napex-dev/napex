// Checker: types — invalid type refs, class and native types, native signatures.

import type * as A from '@napex/parser';
import type { UserClass } from '../classes.ts';
import { PRIMITIVES, UNKNOWN, VOID, named, sameStatic, type StaticType } from '../static-type.ts';
import { Checker, type NativeTypeInfo, hasUnknown, splitTop } from '../checker.ts';

/** types/005, 020. A name no user class, native class or type of the org answers to (docs/explanation/design/language.md). */
export function isInvalidType(ck: Checker, t: A.TypeRef, from: UserClass | undefined): boolean {
  if (!ck.orgTypes || ck.invalid.has(t)) return false;
  const parts = t.name.split('.');
  if (parts.length === 1) {
    // A bare name may be an inner type inherited from a superclass that is not user code.
    for (let c = from; c; c = c.outer) if (ck.table.foreignBase(c)) return false;
  }
  // `Flow.Interview.<Name>` names a flow of the project, so a name it has no flow of is invalid (a Draft or Obsolete flow counts, case core/044).
  if (ck.flows && parts.length === 3 && parts[0]!.toLowerCase() === 'flow' && parts[1]!.toLowerCase() === 'interview') {
    if (ck.flows.has(parts[2]!.toLowerCase())) return false;
    ck.invalid.add(t);
    return true;
  }
  // `Outer.Missing`, `ns.Native.Inner`: the checker does not know every inner type of the left side.
  for (let i = 1; i < parts.length; i++) {
    const left = parts.slice(0, i).join('.');
    if (ck.table.lookup(left, from) || ck.natives.findClass(left)) return false;
  }
  if (ck.orgTypes.mayBeType(t.name)) return false;
  ck.invalid.add(t);
  return true;
}

export function classType(ck: Checker, cls: UserClass): StaticType {
  return named(cls.name, [], cls);
}

export function nativeNamed(ck: Checker, name: string, args: StaticType[] = []): StaticType {
  const native = ck.natives.findClass(name);
  return native ? named(native.name, args) : UNKNOWN;
}

/** A type in a native signature ("List<T>", "Object", "void"), type variables bound by `bind`. */
export function parseSig(ck: Checker, s: string, bind: (v: string) => StaticType | undefined): StaticType {
  const text = s.trim();
  if (text === 'void') return VOID;
  if (/^[A-Z]$/.test(text)) return bind(text) ?? UNKNOWN;
  const m = /^([\w.]+)(?:<(.*)>)?$/.exec(text);
  if (!m) return UNKNOWN;
  const args = m[2] ? splitTop(m[2]).map((a) => parseSig(ck, a, bind)) : [];
  const key = m[1]!.toLowerCase().replace(/^system\./, '');
  if (PRIMITIVES[key]) return named(PRIMITIVES[key]);
  if (key === 'object') return named('Object');
  const native = ck.natives.findClass(m[1]!);
  return native ? named(native.name, args) : UNKNOWN;
}

/**
 * batchable/002-006. A generic system interface such as Database.Batchable<T> is invariant: a class that
 * implements it with other type arguments than the target's cannot be assigned to it.
 */
export function genericInterfaceMismatch(ck: Checker, from: StaticType, to: StaticType): boolean {
  if (from.kind !== 'named' || to.kind !== 'named' || !from.user || to.user || !to.args.length) return false;
  let mismatch = false;
  for (const c of ck.table.lineage(from.user)) {
    for (const i of c.decl.implements) {
      const native = ck.natives.findClass(i.name);
      if (!native || qualifiedNative(native, i.name) !== to.name || i.args.length !== to.args.length) continue;
      const args = i.args.map((a) => ck.resolveRef(a, c));
      if (args.some(hasUnknown) || to.args.some(hasUnknown)) return false;
      if (args.every((a, k) => sameStatic(a, to.args[k]!))) return false;
      mismatch = true;
    }
  }
  return mismatch;
}

/** A namespaced native class written with its namespace prints with it in compile errors: `Database.Batchable<Object>`. */
export function qualifiedNative(native: NativeTypeInfo, written: string): string {
  return native.namespace && written.toLowerCase() === `${native.namespace}.${native.name}`.toLowerCase() ? `${native.namespace}.${native.name}` : native.name;
}
