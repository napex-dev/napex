// Interpreter: calls — running a user or native method whose arguments are values, dispatch on a value's class, and the call stack.

import type * as A from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  boolean,
  defaultObjectString,
  integer,
  ref,
  string,
  typeNameOf,
  type ApexObject,
  type NativeInstanceMethod,
  type SourceLoc,
  type StackFrame,
  type Value,
} from '@napex/plugin-api';
import { looseEquals } from '../ops.ts';
import { pickOverload } from '../registry.ts';
import { isStatic, type UserClass } from '@napex/types';
import { MAX_STACK_DEPTH, type Frame, Interpreter, enumConstant, typeOf, typeRefText } from '../interpreter.ts';
import { localsFor, methodBody, runFrame, tooDeep, type Method } from './bodies.ts';
import { convert } from './convert.ts';
import { equals, stringify, hashCode } from './operators.ts';
import { superOf, nativeBase, nativeClassOf, classOf, asUserObject } from './classes.ts';
import { pickNativeOverload } from './overload-types.ts';
import { chosenMethod, implementation } from './dispatch.ts';
import { findMethod } from './user-overloads.ts';
import { enumMethod, copy } from './objects.ts';
import { nativeContext } from './context.ts';
import { checkStop } from './stop.ts';
import type { Calling } from './static-types.ts';
import { callStub, stubProviderOf, stubbed } from './stubs.ts';

/**
 * A static method of a user class's native base, as a fake's stub's (docs/explanation/design/project.md).
 * undefined if the base has no fitting one.
 */
export function nativeStatic(rt: Interpreter, cls: UserClass, name: string, args: Value[], loc: A.Loc): Value | undefined {
  for (const native of rt.natives.lineage(nativeBase(rt, cls))) {
    const m = pickOverload(native.statics.get(name.toLowerCase()) ?? [], args, rt.accepts);
    if (m) return nested(rt, () => m.impl(nativeContext(rt, loc), args) ?? null);
  }
  return undefined;
}

/** `super.name(args)`: the superclass's method, without virtual dispatch. */
export function callSuper(rt: Interpreter, e: A.CallExpr, f: Frame, evaluate: () => Value[], calling: Calling): Value {
  const parent = f.owner && f.self && superOf(rt, f.owner);
  if (!parent) throw new NotImplementedError('super call outside a subclass instance method', e.loc);
  const chosen = chosenMethod(rt, e);
  const args = evaluate();
  rt.here = e.loc;
  const found = (chosen && implementation(rt, parent, chosen)) ?? findMethod(rt, parent, e.name, args, calling);
  if (found && !found.m.body) throw new NotImplementedError(`super.${e.name}() on an abstract method`, e.loc);
  if (found) return invoke(rt, found.m, args, found.owner, isStatic(found.m) ? undefined : f.self);
  const self = ref(f.self!);
  if (e.name.toLowerCase() === 'tostring' && !args.length) return string(defaultObjectString(f.self!, (x) => stringify(rt, x)));
  if (e.name.toLowerCase() === 'equals' && args.length === 1) return boolean(looseEquals(self, args[0]!));
  throw new NotImplementedError(`method 'super.${e.name}'`, e.loc);
}

/**
 * Instance call with virtual dispatch: user methods first, then the native class of the value. `chosen` is the overload the checker
 * chose; without it (undecided, or the platform calling back) the run-time values choose.
 */
export function callMethod(rt: Interpreter, self: Exclude<Value, null>, name: string, args: Value[], loc: A.Loc, chosen?: A.MethodDecl, calling?: Calling): Value {
  if (self.t === 'Ref') {
    const constant = enumConstant(self.v);
    if (constant) return enumMethod(rt, constant, self, name, args, loc);
    const cls = classOf(rt, self.v);
    if (cls) {
      const found = (chosen && implementation(rt, cls, chosen)) ?? findMethod(rt, cls, name, args, calling);
      if (found && stubbed(found.m) && stubProviderOf(self.v) !== undefined) return callStub(rt, self.v, found, args, loc);
      if (found) return invoke(rt, found.m, args, found.owner, isStatic(found.m) ? undefined : self.v);
      const key = name.toLowerCase();
      if (key === 'equals' && args.length === 1) return boolean(equals(rt, self, args[0]!));
      if (key === 'tostring' && args.length === 0) return string(stringify(rt, self));
      // types/027
      if (key === 'hashcode' && args.length === 0) return integer(hashCode(rt, self));
      // A shallow copy: the fields' values are shared (case objects/031).
      if (key === 'clone' && args.length === 0) return ref(asUserObject(rt, cls, { type: self.v.type, fields: new Map(self.v.fields), ...(self.v.native === undefined ? {} : { native: self.v.native }) }));
    }
  }
  // `i.toString()` on a primitive (case objects/031).
  if (self.t !== 'Ref' && name.toLowerCase() === 'tostring' && args.length === 0) return string(stringify(rt, self));
  const m = nativeMethod(rt, self, name, args, calling);
  if (!m) throw new NotImplementedError(`${typeNameOf(self)}.${name}(${args.map(typeOf).join(', ')})`, loc);
  return callNative(rt, m, self, args, loc);
}

/** The native instance method for a value's runtime type, if its class defines one that fits. */
export function nativeMethod(rt: Interpreter, self: Exclude<Value, null>, name: string, args: Value[], calling?: Calling): NativeInstanceMethod | undefined {
  const key = name.toLowerCase();
  for (const native of rt.natives.lineage(nativeClassOf(rt, self))) {
    const overloads = native.instance.get(key);
    const m = overloads && pickNativeOverload(rt, overloads, args, calling);
    if (m) return m;
  }
  return undefined;
}

export function callNative(rt: Interpreter, m: NativeInstanceMethod, self: Exclude<Value, null>, args: Value[], loc: SourceLoc): Value {
  const converted = self.t === 'Ref' ? toTypeArgs(rt, self.v, m.params, args) : args;
  if (rt.depth >= MAX_STACK_DEPTH) throw tooDeep();
  checkStop();
  rt.depth++;
  try {
    return m.impl(nativeContext(rt, loc), self, converted) ?? null;
  } finally {
    rt.depth--;
  }
}

/** Converts arguments typed by a type variable to the object's type argument: `1` becomes `1.0` in a List<Double> (case collections/029). */
export function toTypeArgs(rt: Interpreter, obj: ApexObject, params: readonly string[], args: Value[]): Value[] {
  const given = obj.type.args;
  if (!given.length || !args.length) return args;
  const typeParams = rt.natives.findClass(obj.type.name)?.typeParams ?? [];
  return args.map((a, i) => {
    const t = given[typeParams.indexOf(params[i]!)];
    return t ? convert(rt, a, t.name) : a;
  });
}

/** Calls a method. A @future method is queued instead, unless `job` says this call is the queued job running. */
export function invoke(rt: Interpreter, m: A.MethodDecl, args: Value[], owner: UserClass | undefined, self?: ApexObject, job = false): Value {
  if (!m.body) throw new NotImplementedError(`abstract method '${m.name}'`, m.loc);
  return runMethod(rt, m, methodBody(rt, m, owner !== undefined), owner ? `Class.${owner.name}.${m.name}` : 'AnonymousBlock', args, owner, self, job);
}

/** `invoke`, with the method's compiled form and its name in stack traces already at hand. */
export function runMethod(rt: Interpreter, m: A.MethodDecl, body: Method, name: string, args: Value[], owner: UserClass | undefined, self: ApexObject | undefined, job = false): Value {
  if (body.future && !job && owner) return enqueueFuture(rt, m, args, owner);
  const returned = runFrame(rt, body.run, localsFor(rt, body, args), owner, self, name);
  return body.gives ? body.gives(rt, returned) : null;
}

/** Queues a call of a @future method, with copies of its arguments (cases tests/Tst_Future). */
export function enqueueFuture(rt: Interpreter, m: A.MethodDecl, args: Value[], owner: UserClass): Value {
  if (rt.asyncKind === 'future' || rt.asyncKind === 'batch') {
    const params = m.params.map((p) => typeRefText(p.type)).join(', ');
    throw new ApexException('System.AsyncException', `Future method cannot be called from a future or batch method: ${owner.name}.${m.name}(${params})`);
  }
  const hooks = rt.natives.futureHooks;
  hooks?.onCall(nativeContext(rt, rt.here));
  const copies = args.map((a) => copy(rt, a));
  const callout = m.annotations.some((a) => a.name.toLowerCase() === 'future' && a.params.callout?.toLowerCase() === 'true');
  const tracked = hooks?.track?.(nativeContext(rt, rt.here), owner.name, m.name);
  const call = () => {
    invoke(rt, m, copies, owner, undefined, true);
    tracked?.('Completed');
  };
  rt.jobs.push({ kind: 'future', run: (jc) => (hooks ? hooks.around(jc, call, callout) : call()), loc: rt.here, seq: rt.jobSeq++, name: `${owner.name}.${m.name}`, failed: tracked && (() => tracked('Failed')) });
  return null;
}

/**
 * Runs one call one level deeper on the Apex call stack. `frame` names user
 * code for stack traces (null: name unknown); native calls have none. An error
 * leaves a frame of user code with its location and stack set.
 */
export function nested(rt: Interpreter, fn: () => Value, frame?: string | null, owner?: UserClass): Value {
  if (rt.depth >= MAX_STACK_DEPTH) throw tooDeep();
  checkStop();
  const { here } = rt;
  rt.depth++;
  if (frame !== undefined) rt.frames.push({ name: frame, callSite: here, owner });
  try {
    return fn();
  } catch (err) {
    throw frame === undefined ? err : rt.located(err, rt.here);
  } finally {
    rt.depth--;
    if (frame !== undefined) {
      rt.frames.pop();
      rt.here = here;
    }
  }
}

/** The Apex call stack, innermost frame first: each frame at the line it is executing. */
export function callStack(rt: Interpreter): StackFrame[] {
  const out: StackFrame[] = [];
  let line = rt.here.line;
  for (let i = rt.frames.length - 1; i >= 0; i--) {
    out.push({ name: rt.frames[i]!.name, line });
    line = rt.frames[i]!.callSite.line;
  }
  return out;
}
