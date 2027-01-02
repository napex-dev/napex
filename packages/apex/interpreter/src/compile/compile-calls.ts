// Interpreter: compiling calls — what a call in the source is made on: a value, a class, a native type, an object's name, or the code's own class.

import type { Frame, Build, CallSite, CodeFrame } from '../program/scope.ts';
import type { Run, Code } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { NotImplementedError, boolean, enumConstant, integer, nullArgument, nullArgumentAt, type Value, idFromText } from '@napex/apex-model';
import { isStatic, type UserClass } from '@napex/apex-type-checker';
import { compileExpr } from './compile.ts';
import { typeOf } from '../operators/literals.ts';
import type { FoundMethod } from '../program/world.ts';
import { chosenMethod, declaredIn, implementation, isVirtual } from '../program/dispatch.ts';
import { instanceCall, nativeStaticCall, runFound, targetFor, type Target } from './call-sites.ts';
import { callSuper, nativeStatic } from '../calls/calls.ts';
import { invoke } from '../calls/frames.ts';
import { CUT, NO_PARENT, argumentCodes, linked, nullAt } from './compiled.ts';
import { after, chainProbe } from '../coverage/probes.ts';
import { linkCode, readingId, startsWithValue } from './compile-names.ts';
import { fieldErrorCode } from './compile-field-errors.ts';
import { targetOfCall } from '../program/names.ts';
import { objectStaticCall } from '../calls/object-statics.ts';
import { enumStatic, nativeEnumStatic } from '../calls/objects.ts';
import { ready } from '../calls/members.ts';
import type { NativeClass } from '../program/registry.ts';
import { findMethod, pickBest } from '../types/user-overloads.ts';
import { declaredTypeOf } from '../types/static-types.ts';
import { systemEquals, systemHashCode } from '../operators/value-semantics.ts';
import { Program } from '../program/program.ts';
import { modeIn } from './bodies.ts';

type Args = (rt: Run, f: Frame) => Value[];

export function callCode(b: Build, e: A.CallExpr, keep: boolean): Code {
  const args = after(argumentCodes(e.args.map((a) => compileExpr(b, a))), chainProbe(b, e));
  const site: CallSite = { exprs: e.args, b };
  if (!e.target) return b.owned ? ownCall(b, e, args, site) : scriptCall(e, args, site);
  if (e.target.kind === 'Super') return (rt, f) => callSuper(rt, e, f, () => args(rt, f), { site, owner: f.owner, script: rt.scriptFrame }, b.method);
  const onValue = fieldErrorCode(b, e, valueCall(b, e, args, site, keep));
  if (startsWithValue(b, e.target)) return onValue;
  const code = linked(b, (program, owner, script) => typeCall(program, b, owner, e, args, site, script) ?? onValue);
  return (rt, f) => {
    rt.at(e.loc);
    return code(rt, f)(rt, f);
  };
}

const SYSTEM_RECEIVERS = new Set(['object', 'integer', 'long', 'decimal', 'double', 'boolean', 'date', 'datetime', 'time', 'id']);

const ID_RECEIVER = new Set(['id']);

function comparedBySystem(b: Build, e: A.CallExpr): ((rt: Run, f: Frame) => boolean) | undefined {
  const key = `${e.name.toLowerCase()}/${e.args.length}`;
  if (key !== 'equals/1' && key !== 'hashcode/0') return undefined;
  return receiverDeclaredIn(b, e, SYSTEM_RECEIVERS);
}

function receiverDeclaredIn(b: Build, e: A.CallExpr, types: ReadonlySet<string>): (rt: Run, f: Frame) => boolean {
  return linked(b, (program, owner, script) => types.has(declaredTypeOf(program, e.target!, owner, b, script) ?? ''));
}

const FORMAT_TAKES_NULL_AS_ARGUMENT = new Set(['integer', 'double']);

function formatsItsReceiver(b: Build, e: A.CallExpr): ((rt: Run, f: Frame) => boolean) | undefined {
  if (e.name.toLowerCase() !== 'format' || e.args.length) return undefined;
  return receiverDeclaredIn(b, e, FORMAT_TAKES_NULL_AS_ARGUMENT);
}

function valueCall(b: Build, e: A.CallExpr, args: Args, site: CallSite, keep: boolean): Code {
  const left = linkCode(b, e.target!);
  const call = instanceCall(e.name, e.args.length, e.loc, site);
  const chosen = linked(b, (program) => chosenMethod(program, e));
  const cut = keep ? CUT : null;
  const bySystem = comparedBySystem(b, e);
  const ofId = bySystem && receiverDeclaredIn(b, e, ID_RECEIVER);
  const asArgument = formatsItsReceiver(b, e);
  const run: Code = (rt, f) => {
    const self = left(rt, f);
    if (self === CUT) return cut;
    if (self === null || self === NO_PARENT) {
      if (e.safe) return cut;
      args(rt, f);
      const compared = bySystem?.(rt, f);
      if (!compared && !asArgument?.(rt, f)) return nullAt(rt, e.loc);
      rt.at(e.loc);
      throw compared ? nullArgumentAt(1) : nullArgument();
    }
    const given = args(rt, f);
    rt.at(e.loc);
    if (bySystem?.(rt, f) && (self.t !== 'Ref' || enumConstant(self.v))) {
      if (!given.length) return integer(systemHashCode(rt, self));
      const other = given[0]!;
      return boolean(other?.t === 'String' && ofId?.(rt, f) ? self.t === 'String' && self.v === (other.id ? other.v : idFromText(other.v)) : systemEquals(rt, self, other));
    }
    return call(rt, self, given, chosen(rt, f), f);
  };
  return ELEMENT_READS.has(e.name.toLowerCase()) ? readingId(b, run, e) : run;
}

const ELEMENT_READS = new Set(['get', 'remove', 'next']);

function typeCall(program: Program, b: Build, owner: UserClass | undefined, e: A.CallExpr, args: Args, site: CallSite, script: CodeFrame | undefined): Code | undefined {
  const on = targetOfCall(program, b, owner, e.target!, script);
  if ('value' in on) return undefined;
  if ('cls' in on) return classCall(program, b, on.cls, e, args, site);
  if ('native' in on) return nativeTypeCall(on.native, on.name, e, args, site);
  return (now, f) => {
    const given = args(now, f);
    now.at(e.loc);
    return objectStaticCall(now, on.unknown, e, given);
  };
}

function classCall(program: Program, b: Build, cls: UserClass, e: A.CallExpr, args: Args, site: CallSite): Code {
  const chosen = chosenMethod(program, e);
  const found = chosen && implementation(program, cls, chosen);
  const target = found && targetFor(modeIn(b), found);
  const run = (now: Run, m: FoundMethod, to: Target | undefined, given: Value[]): Value => {
    if (!isStatic(m.m)) throw new NotImplementedError(`instance method '${e.name}' called on a type`, e.loc);
    return runFound(now, m, to, given, undefined);
  };
  return (now, f) => {
    now.at(e.loc);
    ready(now, cls);
    const given = args(now, f);
    now.at(e.loc);
    if (found) return run(now, found, target, given);
    const fits = findMethod(now.program, cls, e.name, given, { site, owner: f.owner, script: now.scriptFrame });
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
    rt.at(e.loc);
    const v = call(rt, given, f);
    if (v !== undefined) return v;
    if (native.enumConstants) return nativeEnumStatic(rt, native, native.enumConstants, e.name, given, e.loc);
    throw new NotImplementedError(`${name}.${e.name}(${given.map(typeOf).join(', ')})`, e.loc);
  };
}

function scriptCall(e: A.CallExpr, args: Args, site: CallSite): Code {
  return (rt, f) => {
    const chosen = chosenMethod(rt.program, e);
    const given = args(rt, f);
    rt.at(e.loc);
    const methods = rt.scriptMethods.get(e.name.toLowerCase()) ?? [];
    const m = chosen && methods.includes(chosen) ? chosen : pickBest(rt.program, methods, given, { site, owner: undefined, script: rt.scriptFrame }, undefined);
    if (!m) throw new NotImplementedError(`method '${e.name}'`, e.loc);
    return invoke(rt, m, given, undefined);
  };
}

interface Reached extends FoundMethod {
  from: UserClass;
  target?: Target;
}

function ownCall(b: Build, e: A.CallExpr, args: Args, site: CallSite): Code {
  const decided = linked(b, (program, owner): Reached | undefined => {
    const chosen = chosenMethod(program, e);
    const from = owner!;
    const found = chosen && (outwards(from, (c) => implementation(program, c, chosen)) ?? outwards(from, (c) => declaredIn(program, c, chosen)));
    return found && { ...found, target: targetFor(modeIn(b), found) };
  });
  const onThis = instanceCall(e.name, e.args.length, e.loc, site);
  return (rt, f) => {
    const owner = f.owner!;
    const known = decided(rt, f);
    const given = args(rt, f);
    rt.at(e.loc);
    const found = known ?? outwards(owner, (c) => findMethod(rt.program, c, e.name, given, { site, owner, script: rt.scriptFrame }));
    if (found) {
      if (isStatic(found.m)) return runFound(rt, found, found.target, given, undefined);
      if (found.from !== owner || !f.self) throw new NotImplementedError(`instance method '${e.name}' from static code`, e.loc);
      if (!isVirtual(found.m, found.owner)) return runFound(rt, found, found.target, given, f.self);
      return onThis(rt, { t: 'Ref', v: f.self }, given, found.m, f);
    }
    for (let c: UserClass | undefined = owner; c; c = c.outer) {
      const v = nativeStatic(rt, c, e.name, given, e.loc);
      if (v !== undefined) return v;
    }
    throw new NotImplementedError(`method '${e.name}'`, e.loc);
  };
}

function outwards(from: UserClass, find: (c: UserClass) => FoundMethod | undefined): Reached | undefined {
  for (let c: UserClass | undefined = from; c; c = c.outer) {
    const found = find(c);
    if (found) return { ...found, from: c };
  }
  return undefined;
}
