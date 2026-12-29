// Running a user or native method whose arguments are values, as a frame of the Apex call stack.

import type * as A from '@napex/apex-parser';
import { HEAP_BYTES, type ApexObject, type ApexType, type NativeInstanceMethod, NotImplementedError, type SourceLoc, type Value } from '@napex/apex-model';
import type { Calling, Frame } from '../program/scope.ts';
import { type Exec, type Method, Run, type Body } from '../run/run.ts';
import { typeRefText, type UserClass } from '@napex/apex-type-checker';
import { asElement, convert } from '../types/convert.ts';
import { nativeClassOf } from '../program/classes.ts';
import { pickNativeOverload } from '../types/overload-types.ts';
import type { NativeClass } from '../program/registry.ts';

export function invoke(rt: Run, m: A.MethodDecl, args: Value[], owner: UserClass | undefined, self?: ApexObject, job = false): Value {
  if (!m.body) throw new NotImplementedError(`abstract method '${m.name}'`, m.loc);
  return runMethod(rt, m, rt.host.method(rt, m, owner !== undefined), owner ? `Class.${owner.name}.${m.name}` : 'AnonymousBlock', args, owner, self, job);
}

export function runMethod(rt: Run, m: A.MethodDecl, body: Method, name: string, args: Value[], owner: UserClass | undefined, self: ApexObject | undefined, job = false): Value {
  if (body.future && !job && owner) return enqueueFuture(rt, m, args, owner);
  const returned = runFrame(rt, body.run, localsFor(rt, body, args), owner, self, name);
  return body.gives ? body.gives(rt.program, returned) : null;
}

function enqueueFuture(rt: Run, m: A.MethodDecl, args: Value[], owner: UserClass): Value {
  const { jobs } = rt.program;
  if (!jobs) throw new NotImplementedError('@future', rt.here);
  jobs.future(rt.context(rt.here), {
    className: owner.name,
    method: m.name,
    params: m.params.map((p) => typeRefText(p.type)).join(', '),
    args,
    callout: m.annotations.some((a) => a.name.toLowerCase() === 'future' && a.params.callout?.toLowerCase() === 'true'),
    run: (copies) => void invoke(rt, m, copies, owner, undefined, true),
  });
  return null;
}

export function nested(rt: Run, fn: () => Value, frame?: string, owner?: UserClass): Value {
  rt.descend();
  const { here } = rt;
  if (frame !== undefined) rt.push(frame, owner);
  try {
    return fn();
  } catch (err) {
    throw frame === undefined ? err : rt.located(err, rt.here);
  } finally {
    rt.ascend();
    if (frame !== undefined) {
      rt.pop();
      rt.at(here);
    }
  }
}

export function nativeMethod(rt: Run, self: Exclude<Value, null>, name: string, args: Value[], calling?: Calling): NativeInstanceMethod | undefined {
  const key = name.toLowerCase();
  for (const native of rt.program.natives.lineage(nativeClassOf(rt.program, self))) {
    const overloads = native.instance.get(key);
    const m = overloads && pickNativeOverload(rt.program, overloads, args, calling);
    if (m) return m;
  }
  return undefined;
}

export function chargeAnswer(rt: Run, v: Value): Value {
  if (rt.heap !== undefined) rt.allocate(v !== null && v.t === 'String' && !v.id ? HEAP_BYTES.nativeCall + v.v.length : HEAP_BYTES.nativeCall);
  return v;
}

export function callNative(rt: Run, m: NativeInstanceMethod, self: Exclude<Value, null>, args: Value[], loc: SourceLoc): Value {
  const converted = self.t === 'Ref' ? toTypeArgs(rt, self.v, m, args) : args;
  rt.descend();
  try {
    return chargeAnswer(rt, m.impl(rt.context(loc), self, converted) ?? null);
  } finally {
    rt.ascend();
  }
}

export const typeArgSlots = (native: NativeClass | undefined, params: readonly string[]): number[] => params.map((p) => native?.typeParams.indexOf(p) ?? -1);

export function asTypeArgs(rt: Run, given: readonly ApexType[], slots: readonly number[], args: Value[], takesTextAsWritten?: boolean): Value[] {
  return args.map((a, i) => {
    const t = given[slots[i]!];
    return t && !(takesTextAsWritten && a?.t === 'String') ? asElement(a, convert(rt.program, a, t.name)) : a;
  });
}

function toTypeArgs(rt: Run, obj: ApexObject, { params, takesTextAsWritten }: NativeInstanceMethod, args: Value[]): Value[] {
  if (!obj.type.args.length || !args.length) return args;
  return asTypeArgs(rt, obj.type.args, typeArgSlots(rt.program.natives.findClass(obj.type.name), params), args, takesTextAsWritten);
}

export function localsFor(rt: Run, body: Body, args: readonly Value[]): Value[] {
  const locals = new Array<Value>(body.names.body.count);
  const { takes } = body;
  for (let i = 0; i < takes.length; i++) locals[i] = takes[i]!(rt.program, args[i]!);
  return locals;
}

export function runFrame(rt: Run, run: Exec, locals: Value[], owner: UserClass | undefined, self: ApexObject | undefined, name: string): Value {
  rt.descend();
  const f: Frame = { owner, self, locals, ret: null };
  const { here } = rt;
  rt.push(name, owner);
  rt.enter(f);
  try {
    run(rt, f);
    return f.ret;
  } catch (err) {
    throw rt.located(err, rt.here);
  } finally {
    rt.leave();
    rt.ascend();
    rt.pop();
    rt.at(here);
  }
}
