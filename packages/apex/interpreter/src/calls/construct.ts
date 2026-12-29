// Interpreter: construction — `new` on a user class: its fields, initializers and constructors, superclasses' too; and static and instance initializers.

import type { Frame, Calling } from '../program/scope.ts';
import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { HEAP_BYTES, NotImplementedError, ref, type ApexObject, type Value, type SourceLoc, type StackFrame } from '@napex/apex-model';
import type { ConstructorChoice, UserClass } from '@napex/apex-type-checker';
import { typeOf } from '../operators/literals.ts';
import { pickOverload, type NativeClass } from '../program/registry.ts';
import { localsFor, nested } from './frames.ts';
import { asUserObject, isException, nativeBase, superOf } from '../program/classes.ts';
import { chosenConstructor, fieldKeysOf } from '../program/dispatch.ts';
import { nativeConstructors } from './native-objects.ts';
import { pickBest, takesAll } from '../types/user-overloads.ts';
import { runInitializers } from './members.ts';
import { takes } from '../program/accepts.ts';

interface Origin {
  loc: SourceLoc;
  stack: StackFrame[];
}

export function newUser(rt: Run, cls: UserClass, args: Value[], loc: A.Loc, chosen?: ConstructorChoice, calling?: Calling): Value {
  if (cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract')) {
    throw new NotImplementedError(`new on ${cls.decl.typeKind === 'class' ? 'abstract class' : cls.decl.typeKind} ${cls.name}`, loc);
  }
  const obj = blankUser(rt, cls);
  const origin = nativeBase(rt.program, cls) ? { loc, stack: rt.callStack() } : undefined;
  construct(rt, cls, obj, args, loc, origin, chosen, calling);
  return ref(obj);
}

export function blankUser(rt: Run, cls: UserClass): ApexObject {
  const fields = new Map<string, Value>();
  rt.allocate(HEAP_BYTES.object + HEAP_BYTES.reference * fieldKeysOf(rt.program, cls).length);
  for (const key of fieldKeysOf(rt.program, cls)) fields.set(key, null);
  return asUserObject(rt.program, cls, { type: { name: cls.name, args: [] }, fields });
}

function constructNative(rt: Run, base: NativeClass, obj: ApexObject, args: Value[], loc: A.Loc, origin?: Origin, signature?: readonly string[]): void {
  const all = nativeConstructors(rt, base);
  const named = signature?.length === args.length ? all.filter((c) => c.params.join() === signature.join()) : [];
  const ctor = pickOverload(named.length ? named : all, args, (param, v) => takes(rt.program, param, v));
  if (!ctor) throw new NotImplementedError(`constructor ${obj.type.name}(${args.map(typeOf).join(', ')})`, loc);
  ctor.impl(rt.context(origin?.loc ?? loc, origin?.stack), obj, args);
}

function construct(rt: Run, cls: UserClass, obj: ApexObject, args: Value[], loc: A.Loc, origin?: Origin, chosen?: ConstructorChoice, calling?: Calling): void {
  const parent = superOf(rt.program, cls);
  const base = parent ? undefined : nativeBase(rt.program, cls);
  const ctors = cls.decl.constructors;
  const exception = !cls.stub && isException(rt.program, cls);
  const signature = chosen?.kind === 'InheritedConstructor' ? chosen.signature : undefined;
  const declared = chosen?.kind === 'Constructor' ? chosen : undefined;
  const byValue = () => pickBest(rt.program, exception ? ctors.filter((c) => c.params.length === args.length && takesAll(rt.program, c.params, args, cls)) : ctors, args, calling, cls);
  const ctor = signature ? undefined : declared && ctors.includes(declared) ? declared : ctors.length ? byValue() : undefined;
  const name = `Class.${cls.name}.<init>`;
  if (!ctor) {
    if ((ctors.length || args.length) && !nativeBase(rt.program, cls)) throw new NotImplementedError(`constructor ${cls.name}(${args.map(typeOf).join(', ')})`, loc);
    nested(rt, () => {
      if (parent) construct(rt, parent, obj, args, loc, origin, exception ? { kind: 'InheritedConstructor', signature: signature ?? [] } : undefined);
      else if (base) constructNative(rt, base, obj, args, loc, origin, signature);
      runInitializers(rt, cls, obj);
      return null;
    }, name, cls);
    return;
  }
  const body = rt.host.constructorBody(rt, ctor);
  const f: Frame = { owner: cls, self: obj, locals: localsFor(rt, body, args), ret: null };
  rt.enter(f);
  try {
    nested(rt, () => {
      body.enter?.(rt);
      const { chained } = body;
      const chain = (to: UserClass) => {
        const { call, b } = chained!;
        const given = chained!.args(rt, f);
        rt.at(call.loc);
        construct(rt, to, obj, given, call.loc, origin, chosenConstructor(rt.program, call), { site: { exprs: call.args, b }, owner: cls, script: rt.scriptFrame });
      };
      if (chained?.call.which === 'this') chain(cls);
      else {
        runInitializers(rt, cls, obj);
        if (parent && chained) chain(parent);
        else if (parent) {
          rt.at(ctor.loc);
          construct(rt, parent, obj, [], ctor.loc, origin);
        } else if (base && !(cls.stub && !chained && !nativeConstructors(rt, base).some((c) => !c.params.length))) {
          const at = chained?.call.loc ?? ctor.loc;
          const given = chained ? chained.args(rt, f) : [];
          rt.at(at);
          constructNative(rt, base, obj, given, at, origin);
        } else if (chained) throw new NotImplementedError(`super() in ${cls.name}, which has no superclass`, chained.call.loc);
      }
      body.run(rt, f);
      return null;
    }, name, cls);
  } finally {
    rt.leave();
  }
}
