// Interpreter: compiling calls — what a call in the source is made on: a value, a class, a native type, an object's name, or the code's own class.

import type * as A from '@napex/parser';
import { NotImplementedError, type Value } from '@napex/plugin-api';
import { isStatic, type UserClass } from '@napex/types';
import { compileExpr, typeOf, type FoundMethod, type Frame, type Interpreter } from '../interpreter.ts';
import { instanceCall, nativeStaticCall, runFound, targetFor, type Target } from './call-sites.ts';
import { callSuper, invoke, nativeStatic } from './calls.ts';
import { CUT, NO_PARENT, argumentCodes, linked, nullAt, type Build, type CallSite, type Code } from './compiled.ts';
import { after, chainProbe } from './probes.ts';
import { linkCode, startsWithValue } from './compile-names.ts';
import { chosenMethod, declaredIn, implementation, isVirtual } from './dispatch.ts';
import { fieldErrorCode } from './fielderrors.ts';
import { targetOfCall } from './names.ts';
import { objectStaticCall } from './object-statics.ts';
import { enumStatic, nativeEnumStatic, ready } from './objects.ts';
import type { NativeClass } from '../registry.ts';
import { findMethod, pickBest } from './user-overloads.ts';

type Args = (rt: Interpreter, f: Frame) => Value[];

/** `keep`: the next link of the chain is told when a `?.` cut it (CUT). */
export function callCode(b: Build, e: A.CallExpr, keep: boolean): Code {
  // Coverage: the name's line runs after the arguments; every way of calling evaluates them last.
  const args = after(argumentCodes(e.args.map((a) => compileExpr(b, a))), chainProbe(b, e));
  const site: CallSite = { exprs: e.args, b };
  if (!e.target) return b.owned ? ownCall(b, e, args, site) : scriptCall(e, args, site);
  if (e.target.kind === 'Super') return (rt, f) => callSuper(rt, e, f, () => args(rt, f), { site, owner: f.owner });
  const onValue = fieldErrorCode(b, e, valueCall(b, e, args, site, keep));
  if (startsWithValue(b, e.target)) return onValue;
  const code = linked(b, (rt, f) => typeCall(rt, b, f.owner, e, args, site) ?? onValue);
  return (rt, f) => {
    rt.here = e.loc;
    return code(rt, f)(rt, f);
  };
}

function valueCall(b: Build, e: A.CallExpr, args: Args, site: CallSite, keep: boolean): Code {
  const left = linkCode(b, e.target!);
  const call = instanceCall(e.name, e.args.length, e.loc, site);
  const chosen = linked(b, (rt) => chosenMethod(rt, e));
  const cut = keep ? CUT : null;
  return (rt, f) => {
    const self = left(rt, f);
    if (self === null || self === NO_PARENT) return e.safe ? cut : nullAt(rt, e.loc);
    if (self === CUT) return cut;
    const given = args(rt, f);
    rt.here = e.loc;
    return call(rt, self, given, chosen(rt, f), f);
  };
}

/** A call on a type; undefined when the target is a value. */
function typeCall(rt: Interpreter, b: Build, owner: UserClass | undefined, e: A.CallExpr, args: Args, site: CallSite): Code | undefined {
  const on = targetOfCall(rt, b, owner, e.target!);
  if ('value' in on) return undefined;
  if ('cls' in on) return classCall(rt, on.cls, e, args, site);
  if ('native' in on) return nativeTypeCall(on.native, on.name, e, args, site);
  return (now, f) => {
    const given = args(now, f);
    now.here = e.loc;
    return objectStaticCall(now, on.unknown, e, given);
  };
}

function classCall(rt: Interpreter, cls: UserClass, e: A.CallExpr, args: Args, site: CallSite): Code {
  const chosen = chosenMethod(rt, e);
  const found = chosen && implementation(rt, cls, chosen);
  const target = found && targetFor(rt, found);
  const run = (now: Interpreter, m: FoundMethod, to: Target | undefined, given: Value[]): Value => {
    if (!isStatic(m.m)) throw new NotImplementedError(`instance method '${e.name}' called on a type`, e.loc);
    return runFound(now, m, to, given, undefined);
  };
  return (now, f) => {
    now.here = e.loc;
    ready(now, cls);
    const given = args(now, f);
    now.here = e.loc;
    if (found) return run(now, found, target, given);
    const fits = findMethod(now, cls, e.name, given, { site, owner: f.owner });
    if (fits) return run(now, fits, undefined, given);
    if (cls.decl.typeKind === 'enum') return enumStatic(now, cls, e.name, given, e.loc);
    const v = nativeStatic(now, cls, e.name, given, e.loc);
    if (v === undefined) throw new NotImplementedError(`method '${cls.name}.${e.name}'`, e.loc);
    return v;
  };
}

function nativeTypeCall(native: NativeClass, name: string, e: A.CallExpr, args: Args, site: CallSite): Code {
  const call = nativeStaticCall(native.statics.get(e.name.toLowerCase()) ?? [], e.args.length, e.loc, site);
  return (rt, f) => {
    const given = args(rt, f);
    rt.here = e.loc;
    const v = call(rt, given, f);
    if (v !== undefined) return v;
    if (native.enumConstants) return nativeEnumStatic(rt, native, native.enumConstants, e.name, given, e.loc);
    throw new NotImplementedError(`${name}.${e.name}(${given.map(typeOf).join(', ')})`, e.loc);
  };
}

/** `name(args)` in a script or trigger, or in a method of one. */
function scriptCall(e: A.CallExpr, args: Args, site: CallSite): Code {
  return (rt, f) => {
    const chosen = chosenMethod(rt, e);
    const given = args(rt, f);
    rt.here = e.loc;
    const methods = rt.scriptMethods.get(e.name.toLowerCase()) ?? [];
    const m = chosen && methods.includes(chosen) ? chosen : pickBest(rt, methods, given, { site, owner: undefined });
    if (!m) throw new NotImplementedError(`method '${e.name}'`, e.loc);
    return invoke(rt, m, given, undefined);
  };
}

/** A method an unqualified name reaches, and the class it was found from: the code's own or one it is nested in. */
interface Reached extends FoundMethod {
  from: UserClass;
  target?: Target;
}

/** `name(args)` in a class: a method of the class or one it is nested in. */
function ownCall(b: Build, e: A.CallExpr, args: Args, site: CallSite): Code {
  // The chosen method is in the class or one it is nested in; an interface's own, in an abstract class, has no implementation here.
  const decided = linked(b, (rt, f): Reached | undefined => {
    const chosen = chosenMethod(rt, e);
    const owner = f.owner!;
    const found = chosen && (outwards(owner, (c) => implementation(rt, c, chosen)) ?? outwards(owner, (c) => declaredIn(rt, c, chosen)));
    return found && { ...found, target: targetFor(rt, found) };
  });
  const onThis = instanceCall(e.name, e.args.length, e.loc, site);
  return (rt, f) => {
    const owner = f.owner!;
    const known = decided(rt, f);
    const given = args(rt, f);
    rt.here = e.loc;
    const found = known ?? outwards(owner, (c) => findMethod(rt, c, e.name, given, { site, owner }));
    if (found) {
      if (isStatic(found.m)) return runFound(rt, found, found.target, given, undefined);
      if (found.from !== owner || !f.self) throw new NotImplementedError(`instance method '${e.name}' from static code`, e.loc);
      // A private method that is not virtual runs as the class that calls it declares it.
      if (!isVirtual(found.m, found.owner)) return runFound(rt, found, found.target, given, f.self);
      // Any other unqualified instance call is a call on `this`: virtual (case inherit/005).
      return onThis(rt, { t: 'Ref', v: f.self }, given, found.m, f);
    }
    for (let c: UserClass | undefined = owner; c; c = c.outer) {
      const v = nativeStatic(rt, c, e.name, given, e.loc);
      if (v !== undefined) return v;
    }
    throw new NotImplementedError(`method '${e.name}'`, e.loc);
  };
}

/**
 * The nearest of `from` and the classes it is nested in that `find` answers for, with what it answered. No overload of the name
 * fits in a class: the search goes on in the enclosing class (inherit/048).
 */
function outwards(from: UserClass, find: (c: UserClass) => FoundMethod | undefined): Reached | undefined {
  for (let c: UserClass | undefined = from; c; c = c.outer) {
    const found = find(c);
    if (found) return { ...found, from: c };
  }
  return undefined;
}
