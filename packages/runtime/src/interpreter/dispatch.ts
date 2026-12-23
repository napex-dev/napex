// Interpreter: dispatch — the method a run-time class runs for the overload the checker chose (docs/explanation/design/language.md): overrides and interfaces, never another signature.

import type * as A from '@napex/parser';
import { formatType } from '@napex/plugin-api';
import { isStatic, type UserClass } from '@napex/types';
import type { FoundMethod, Interpreter } from '../interpreter.ts';
import { lineage, lookupClass } from './classes.ts';
import { apexType } from './typing.ts';

/** The class's lineage, then the interfaces it implements or extends, transitively. */
function supertypes(rt: Interpreter, cls: UserClass): UserClass[] {
  const out = [...lineage(rt, cls)];
  for (const c of out) {
    for (const i of c.decl.implements) {
      const iface = lookupClass(rt, i.name, c.outer ?? c);
      if (iface && !out.includes(iface)) out.push(iface);
    }
  }
  return out;
}

/** The method or constructor the checker chose for the call; undefined when it left the call undecided, or did not run. */
export function chosenMethod(rt: Interpreter, call: A.Expr): A.MethodDecl | undefined {
  return rt.choices.get(call) as A.MethodDecl | undefined;
}

/** The constructor the checker chose for `new C(…)`, `this(…)` or `super(…)`. */
export function chosenConstructor(rt: Interpreter, call: A.Expr): A.ConstructorDecl | undefined {
  return rt.choices.get(call) as A.ConstructorDecl | undefined;
}

/** The chosen method with the class among `cls`'s supertypes that declares it; undefined when none does. */
export function declaredIn(rt: Interpreter, cls: UserClass, m: A.MethodDecl): FoundMethod | undefined {
  const owner = supertypes(rt, cls).find((c) => c.methods.get(m.name.toLowerCase())?.includes(m));
  return owner && { m, owner };
}

/** A method's parameter types by the classes they name, so `Filter` and `SOQL.Filter` are one. */
function signature(rt: Interpreter, m: A.MethodDecl, owner: UserClass): string {
  return m.params.map((p) => formatType(apexType(rt, p.type, owner)).toLowerCase()).join(',');
}

/**
 * Whether a subclass's method of the same signature runs in the method's place. A private method is not virtual, but a
 * `private virtual` one of a class at apiVersion 60 or lower is, with or without `override` (case tests/Tst_PrivateOverride).
 */
export function isVirtual(m: A.MethodDecl, owner: UserClass): boolean {
  if (!m.modifiers.includes('private')) return true;
  return (owner.apiVersion ?? Infinity) <= 60 && ['virtual', 'abstract', 'override'].some((k) => m.modifiers.includes(k));
}

function resolveImplementation(rt: Interpreter, cls: UserClass, m: A.MethodDecl): FoundMethod | undefined {
  const declared = declaredIn(rt, cls, m);
  if (!declared || isStatic(m) || !isVirtual(m, declared.owner)) return declared;
  const wanted = signature(rt, m, declared.owner);
  for (const owner of lineage(rt, cls)) {
    const found = owner.methods.get(m.name.toLowerCase())?.find((o) => o === m || (o.params.length === m.params.length && signature(rt, o, owner) === wanted));
    if (found) return { m: found, owner };
  }
  return undefined;
}

/**
 * What a call of the chosen method runs on an object of class `cls`: the nearest method of its signature. Worked out once per class
 * and method. undefined when `cls` is not a subtype of the declaring class, or nothing implements an interface's method.
 */
export function implementation(rt: Interpreter, cls: UserClass, m: A.MethodDecl): FoundMethod | undefined {
  const known = rt.world.info(cls).implementations;
  let found = known.get(m);
  if (found === undefined) known.set(m, (found = resolveImplementation(rt, cls, m) ?? null));
  return found ?? undefined;
}
