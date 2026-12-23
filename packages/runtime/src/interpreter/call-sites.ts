// Interpreter: call sites — a call in the source, with the method it ran last time kept for the next: by the object's class for a source class, by the native type for the rest.

import type * as A from '@napex/parser';
import { sobjectOf, type ApexObject, type ApexType, type NativeInstanceMethod, type NativeMethod, type Value } from '@napex/plugin-api';
import { isStatic, type UserClass } from '@napex/types';
import { MAX_STACK_DEPTH, enumConstant, type FoundMethod, type Frame, type Interpreter } from '../interpreter.ts';
import type { NativeClass } from '../registry.ts';
import { methodBody, tooDeep, type Method } from './bodies.ts';
import { callMethod, invoke, runMethod } from './calls.ts';
import type { CallSite } from './compiled.ts';
import { nativeContext, staticContext } from './context.ts';
import { converter } from './convert.ts';
import { implementation } from './dispatch.ts';
import { pickNativeOverload } from './overload-types.ts';
import { checkStop } from './stop.ts';
import { stubProviderOf } from './stubs.ts';
import type { ClassInfo, World } from './world.ts';

/** A method found once, ready to run: its code and its name in stack traces. */
export interface Target {
  readonly m: A.MethodDecl;
  readonly owner: UserClass;
  readonly body: Method;
  readonly name: string;
  readonly isStatic: boolean;
}

/** Undefined for a method without a body, which `invoke` refuses when it is called. */
export function targetFor(rt: Interpreter, found: FoundMethod): Target | undefined {
  const { m, owner } = found;
  return m.body ? { m, owner, body: methodBody(rt, m, true), name: `Class.${owner.name}.${m.name}`, isStatic: isStatic(m) } : undefined;
}

export const runTarget = (rt: Interpreter, t: Target, args: Value[], self: ApexObject | undefined): Value => runMethod(rt, t.m, t.body, t.name, args, t.owner, t.isStatic ? undefined : self);

/** Calls a found method, through its kept target when it has one. */
export const runFound = (rt: Interpreter, found: FoundMethod, target: Target | undefined, args: Value[], self: ApexObject | undefined): Value =>
  target ? runTarget(rt, target, args, self) : invoke(rt, found.m, args, found.owner, isStatic(found.m) ? undefined : self);

/** The one method of the name and number of parameters that the nearest native class with the name has; undefined when several could fit. */
function onlyNative(rt: Interpreter, native: NativeClass | undefined, key: string, arity: number): NativeInstanceMethod | undefined {
  // An enum constant's methods are the interpreter's own (enumMethod).
  if (!native || native.enumConstants) return undefined;
  for (const c of rt.natives.lineage(native)) {
    const fits = c.instance.get(key)?.filter((o) => o.params.length === arity);
    if (fits?.length) return fits.length === 1 ? fits[0] : undefined;
  }
  return undefined;
}

/** Whether every parameter takes its argument. A type variable (`T`, `K`, `V`) takes anything. */
function takesAll(rt: Interpreter, params: readonly string[], args: readonly Value[]): boolean {
  for (let i = 0; i < params.length; i++) {
    const p = params[i]!;
    if (p.length !== 1 && !rt.accepts(p, args[i]!)) return false;
  }
  return true;
}

export type InstanceCall = (rt: Interpreter, self: Exclude<Value, null>, args: Value[], chosen?: A.MethodDecl, f?: Frame) => Value;

/** A call of `name` on values, one such per place in the source. `site` gives the declared types of the arguments when they must decide. */
export function instanceCall(name: string, arity: number, loc: A.Loc, site?: CallSite): InstanceCall {
  const key = name.toLowerCase();
  // `i.toString()` on a primitive is the interpreter's own (callMethod).
  const own = key === 'tostring' && arity === 0;
  let world: World | undefined;
  // The last source class called on, for the overload the checker chose.
  let info: ClassInfo | undefined;
  let chosenFor: A.MethodDecl | undefined;
  let target: Target | undefined;
  // The last native type called on.
  let type: string | undefined;
  let method: NativeInstanceMethod | undefined;
  /** By parameter, the index of the type argument it is typed by, or -1. */
  let typed: readonly number[] | undefined;

  const linkNative = (rt: Interpreter, of: string): void => {
    world = rt.world;
    type = of;
    const native = rt.natives.findClass(of);
    method = onlyNative(rt, native, key, arity);
    const at = method?.params.map((p) => native!.typeParams.indexOf(p));
    typed = at?.some((i) => i >= 0) ? at : undefined;
  };

  return (rt, self, args, chosen, f) => {
    const calling = site && f && { site, owner: f.owner };
    if (self.t === 'Ref' && self.v.user !== undefined) {
      const obj = self.v;
      if (chosen === undefined || (obj.native !== undefined && (stubProviderOf(obj) !== undefined || enumConstant(obj)))) return callMethod(rt, self, name, args, loc, chosen, calling);
      if (obj.user !== info || chosen !== chosenFor || info!.world !== rt.world) {
        const now = obj.user as ClassInfo;
        const found = now.world === rt.world ? implementation(rt, now.cls, chosen) : undefined;
        const made = found && targetFor(rt, found);
        if (!made) return callMethod(rt, self, name, args, loc, chosen, calling);
        info = now;
        chosenFor = chosen;
        target = made;
      }
      return runTarget(rt, target!, args, obj);
    }
    const of = self.t !== 'Ref' ? self.t : sobjectOf(self.v) ? 'SObject' : self.v.type.name;
    if (of !== type || world !== rt.world) linkNative(rt, of);
    if (method === undefined || (own && self.t !== 'Ref') || !takesAll(rt, method.params, args)) return callMethod(rt, self, name, args, loc, chosen, calling);
    if (typed !== undefined && self.t === 'Ref') args = asTypeArgs(rt, self.v.type.args, typed, args);
    if (rt.depth >= MAX_STACK_DEPTH) throw tooDeep();
    checkStop();
    rt.depth++;
    try {
      return method.impl(nativeContext(rt, loc), self, args) ?? null;
    } finally {
      rt.depth--;
    }
  };
}

/** Arguments typed by a type variable, converted to the object's type argument (`toTypeArgs` in calls.ts). */
function asTypeArgs(rt: Interpreter, given: readonly ApexType[], typed: readonly number[], args: Value[]): Value[] {
  const out = args.slice();
  for (let i = 0; i < typed.length; i++) {
    const t = given[typed[i]!];
    if (t) out[i] = converter(t.name)(rt, args[i]!);
  }
  return out;
}

/** A call of a native class's static methods of one name: the only one with that many parameters, else the one the arguments pick. The call gives undefined when none takes them. */
export function nativeStaticCall(overloads: readonly NativeMethod[], arity: number, loc: A.Loc, site: CallSite): (rt: Interpreter, args: Value[], f: Frame) => Value | undefined {
  const fits = overloads.filter((o) => o.params.length === arity);
  const only = fits.length === 1 ? fits[0] : undefined;
  return (rt, args, f) => {
    const calling = { site, owner: f.owner };
    const m = only ? (takesAll(rt, only.params, args) ? only : undefined) : pickNativeOverload(rt, fits, args, calling);
    if (!m) return undefined;
    rt.callerFrame = { f, b: site.b };
    if (rt.depth >= MAX_STACK_DEPTH) throw tooDeep();
    checkStop();
    rt.depth++;
    try {
      return m.impl(staticContext(rt, loc, calling), args) ?? null;
    } finally {
      rt.depth--;
    }
  };
}
