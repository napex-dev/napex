// Interpreter: construction — `new` on a user class: its fields, initializers and constructors, superclasses' too; and static and instance initializers.

import type * as A from '@napex/parser';
import { NotImplementedError, ref, type ApexObject, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { typeOf, type Frame, type Interpreter, type Origin } from '../interpreter.ts';
import { pickOverload, type NativeClass } from '../registry.ts';
import { constructorBody, initializersOf, localsFor } from './bodies.ts';
import { callStack, nested } from './calls.ts';
import { pastInitializer } from './census.ts';
import { asUserObject, nativeBase, superOf } from './classes.ts';
import { nativeContext } from './context.ts';
import { convert } from './convert.ts';
import { chosenConstructor } from './dispatch.ts';
import { instanceFieldAccess, staticAccess, type Access } from './names.ts';
import { fieldKeysOf, nativeConstructors } from './objects.ts';
import type { Calling } from './static-types.ts';
import { pickBest } from './user-overloads.ts';

/** `new C(args)` on a user class. */
export function newUser(rt: Interpreter, cls: UserClass, args: Value[], loc: A.Loc, chosen?: A.ConstructorDecl, calling?: Calling): Value {
  if (cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract')) {
    throw new NotImplementedError(`new on ${cls.decl.typeKind === 'class' ? 'abstract class' : cls.decl.typeKind} ${cls.name}`, loc);
  }
  const obj = blankUser(rt, cls);
  // The native part records where `new` ran, whatever constructors run in between (case exceptions/036).
  const origin = nativeBase(rt, cls) ? { loc, stack: callStack(rt) } : undefined;
  construct(rt, cls, obj, args, loc, origin, chosen, calling);
  return ref(obj);
}

/** An object of a user class with every instance field null. */
export function blankUser(rt: Interpreter, cls: UserClass): ApexObject {
  const fields = new Map<string, Value>();
  for (const key of fieldKeysOf(rt, cls)) fields.set(key, null);
  return asUserObject(rt, cls, { type: { name: cls.name, args: [] }, fields });
}

/** Runs a class's static initializers, or an object's for the part `cls` declares. */
export function runInitializers(rt: Interpreter, cls: UserClass, self: ApexObject | undefined): void {
  const { names, list } = initializersOf(rt, cls.decl, self === undefined);
  if (!list.length) return;
  const targets = initializerTargets(rt, cls, self === undefined);
  const f: Frame = { owner: cls, self, locals: new Array<Value>(names.body.count), ret: null };
  for (let i = 0; i < list.length; i++) {
    const code = list[i]!;
    if ('run' in code) {
      code.run(rt, f);
      continue;
    }
    try {
      const v = code.value(rt, f);
      const to = targets[i]!;
      rt.here = code.init.value.loc;
      to.write(rt, f, convert(rt, v, to.type.name));
    } catch (err) {
      if (!pastInitializer(rt, err, code.init.value)) throw err;
    }
  }
}

/** The member each field initializer of a class sets, by the initializer's place; undefined for a block. */
function initializerTargets(rt: Interpreter, cls: UserClass, isStatic: boolean): readonly (Access | undefined)[] {
  const info = rt.world.info(cls);
  const known = isStatic ? info.staticTargets : info.instanceTargets;
  if (known) return known;
  const found = cls.decl.initializers
    .filter((i) => i.static === isStatic)
    .map((i) => (i.kind === 'InitBlock' ? undefined : isStatic ? staticAccess(cls, i.name) : instanceFieldAccess(rt, cls, i.name.toLowerCase())));
  if (isStatic) info.staticTargets = found;
  else info.instanceTargets = found;
  return found;
}

/**
 * Runs a native constructor on a user object whose lineage tops out at a
 * native class. Its context is the `new` expression: location and stack.
 */
function constructNative(rt: Interpreter, base: NativeClass, obj: ApexObject, args: Value[], loc: A.Loc, origin?: Origin): void {
  const ctor = pickOverload(nativeConstructors(rt, base), args, rt.accepts);
  if (!ctor) throw new NotImplementedError(`constructor ${obj.type.name}(${args.map(typeOf).join(', ')})`, loc);
  ctor.impl(nativeContext(rt, origin?.loc ?? loc, origin?.stack), obj, args);
}

/**
 * Runs one class's part of construction. Observed order (cases inherit/003,
 * 013, 031-034): a class with an explicit constructor runs its own field
 * initializers first and then its superclass constructor; a class without one
 * runs its superclass constructor first and then its field initializers.
 */
function construct(rt: Interpreter, cls: UserClass, obj: ApexObject, args: Value[], loc: A.Loc, origin?: Origin, chosen?: A.ConstructorDecl, calling?: Calling): void {
  const parent = superOf(rt, cls);
  const base = parent ? undefined : nativeBase(rt, cls);
  const ctors = cls.decl.constructors;
  const ctor = chosen && ctors.includes(chosen) ? chosen : ctors.length ? pickBest(rt, ctors, args, calling) : undefined;
  const name = `Class.${cls.name}.<init>`;
  if (!ctor) {
    // No constructor of its own fits: the default one, or, under a native
    // base such as Exception, the native constructors (cases exceptions/008, 017).
    if ((ctors.length || args.length) && !nativeBase(rt, cls)) throw new NotImplementedError(`constructor ${cls.name}(${args.map(typeOf).join(', ')})`, loc);
    nested(rt, () => {
      if (parent) construct(rt, parent, obj, args, loc, origin);
      else if (base) constructNative(rt, base, obj, args, loc, origin);
      runInitializers(rt, cls, obj);
      return null;
    }, name, cls);
    return;
  }
  const body = constructorBody(rt, ctor);
  const f: Frame = { owner: cls, self: obj, locals: localsFor(rt, body, args), ret: null };
  nested(rt, () => {
    body.enter?.(rt);
    const { chained } = body;
    // `this(…)` and `super(…)`, with the constructor the checker chose for it.
    const chain = (to: UserClass) => {
      const { call, b } = chained!;
      const given = chained!.args(rt, f);
      rt.here = call.loc;
      construct(rt, to, obj, given, call.loc, origin, chosenConstructor(rt, call), { site: { exprs: call.args, b }, owner: cls });
    };
    if (chained?.call.which === 'this') chain(cls);
    else {
      runInitializers(rt, cls, obj);
      if (parent && chained) chain(parent);
      else if (parent) {
        rt.here = ctor.loc;
        construct(rt, parent, obj, [], ctor.loc, origin);
      } else if (base && !(cls.stub && !chained && !nativeConstructors(rt, base).some((c) => !c.params.length))) {
        // A fake's own constructor skips a stub constructor that does nothing, so it may declare one the package lists none like.
        const at = chained?.call.loc ?? ctor.loc;
        const given = chained ? chained.args(rt, f) : [];
        rt.here = at;
        constructNative(rt, base, obj, given, at, origin);
      } else if (chained) throw new NotImplementedError(`super() in ${cls.name}, which has no superclass`, chained.call.loc);
    }
    body.run(rt, f);
    return null;
  }, name, cls);
}
