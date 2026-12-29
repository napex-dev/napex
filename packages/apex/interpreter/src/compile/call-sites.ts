// Interpreter: call sites — a call in the source, with the method it ran last time kept for the next: by the object's class for a source class, by the native type for the rest.

import type { Frame, CallSite } from '../program/scope.ts';
import type { Run, Method } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { sobjectOf, type ApexObject, type NativeInstanceMethod, type NativeMethod, type Value, enumConstant } from '@napex/apex-model';
import { isStatic, type UserClass } from '@napex/apex-type-checker';
import type { FoundMethod, ClassInfo, World } from '../program/world.ts';
import { implementation } from '../program/dispatch.ts';
import type { NativeClass } from '../program/registry.ts';
import { methodBody, type Mode, modeOf } from './bodies.ts';
import { callMethod } from '../calls/calls.ts';
import { asTypeArgs, chargeAnswer, invoke, runMethod, typeArgSlots } from '../calls/frames.ts';
import { pickNativeOverload } from '../types/overload-types.ts';
import { stubProviderOf } from '../calls/stubs.ts';
import { takes } from '../program/accepts.ts';

export interface Target {
  readonly m: A.MethodDecl;
  readonly owner: UserClass;
  readonly body: Method;
  readonly name: string;
  readonly isStatic: boolean;
}

export function targetFor(mode: Mode, found: FoundMethod): Target | undefined {
  const { m, owner } = found;
  return m.body ? { m, owner, body: methodBody(mode, m, true), name: `Class.${owner.name}.${m.name}`, isStatic: isStatic(m) } : undefined;
}

const runTarget = (rt: Run, t: Target, args: Value[], self: ApexObject | undefined): Value => runMethod(rt, t.m, t.body, t.name, args, t.owner, t.isStatic ? undefined : self);

export const runFound = (rt: Run, found: FoundMethod, target: Target | undefined, args: Value[], self: ApexObject | undefined): Value =>
  target ? runTarget(rt, target, args, self) : invoke(rt, found.m, args, found.owner, isStatic(found.m) ? undefined : self);

function onlyNative(rt: Run, native: NativeClass | undefined, key: string, arity: number): NativeInstanceMethod | undefined {
  if (!native || native.enumConstants) return undefined;
  for (const c of rt.program.natives.lineage(native)) {
    const fits = c.instance.get(key)?.filter((o) => o.params.length === arity);
    if (fits?.length) return fits.length === 1 ? fits[0] : undefined;
  }
  return undefined;
}

function takesAll(rt: Run, params: readonly string[], args: readonly Value[]): boolean {
  for (let i = 0; i < params.length; i++) {
    const p = params[i]!;
    if (p.length !== 1 && !takes(rt.program, p, args[i]!)) return false;
  }
  return true;
}

export type InstanceCall = (rt: Run, self: Exclude<Value, null>, args: Value[], chosen?: A.MethodDecl, f?: Frame) => Value;

export function instanceCall(name: string, arity: number, loc: A.Loc, site?: CallSite): InstanceCall {
  const key = name.toLowerCase();
  const own = key === 'tostring' && arity === 0;
  let world: World | undefined;
  let info: ClassInfo | undefined;
  let chosenFor: A.MethodDecl | undefined;
  let target: Target | undefined;
  let type: string | undefined;
  let method: NativeInstanceMethod | undefined;
  let typed: readonly number[] | undefined;

  const linkNative = (rt: Run, of: string): void => {
    world = rt.program.world;
    type = of;
    const native = rt.program.natives.findClass(of);
    method = onlyNative(rt, native, key, arity);
    const at = method && typeArgSlots(native, method.params);
    typed = at?.some((i) => i >= 0) ? at : undefined;
  };

  return (rt, self, args, chosen, f) => {
    const calling = site && f && { site, owner: f.owner, script: rt.scriptFrame };
    if (self.t === 'Ref' && self.v.user !== undefined) {
      const obj = self.v;
      if (chosen === undefined || (obj.native !== undefined && (stubProviderOf(obj) !== undefined || enumConstant(obj)))) return callMethod(rt, self, name, args, loc, chosen, calling);
      if (obj.user !== info || chosen !== chosenFor || info!.world !== rt.program.world) {
        const now = obj.user as ClassInfo;
        const found = now.world === rt.program.world ? implementation(rt.program, now.cls, chosen) : undefined;
        const made = found && targetFor(modeOf(rt), found);
        if (!made) return callMethod(rt, self, name, args, loc, chosen, calling);
        info = now;
        chosenFor = chosen;
        target = made;
      }
      return runTarget(rt, target!, args, obj);
    }
    const of = self.t !== 'Ref' ? self.t : sobjectOf(self.v) ? 'SObject' : self.v.type.name;
    if (of !== type || world !== rt.program.world) linkNative(rt, of);
    if (method === undefined || (own && self.t !== 'Ref') || !takesAll(rt, method.params, args)) return callMethod(rt, self, name, args, loc, chosen, calling);
    if (typed !== undefined && self.t === 'Ref') args = asTypeArgs(rt, self.v.type.args, typed, args, method.takesTextAsWritten);
    rt.descend();
    try {
      return chargeAnswer(rt, method.impl(rt.context(loc), self, args) ?? null);
    } finally {
      rt.ascend();
    }
  };
}

export function nativeStaticCall(overloads: readonly NativeMethod[], arity: number, loc: A.Loc, site: CallSite): (rt: Run, args: Value[], f: Frame) => Value | undefined {
  const fits = overloads.filter((o) => o.params.length === arity);
  const only = fits.length === 1 ? fits[0] : undefined;
  return (rt, args, f) => {
    const calling = { site, owner: f.owner, script: rt.scriptFrame };
    const m = only ? (takesAll(rt, only.params, args) ? only : undefined) : pickNativeOverload(rt.program, fits, args, calling);
    if (!m) return undefined;
    rt.calledFrom({ f, b: site.b });
    rt.descend();
    try {
      return chargeAnswer(rt, m.impl(rt.context(loc), args) ?? null);
    } finally {
      rt.ascend();
    }
  };
}
