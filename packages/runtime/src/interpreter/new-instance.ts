// Interpreter: Type.newInstance — what the org makes without arguments and what it refuses (case tests/Tst_TypeNewInstance).

import type * as A from '@napex/parser';
import { ApexException, NotImplementedError, type ApexType, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import type { Interpreter } from '../interpreter.ts';
import { newUser } from './construct.ts';
import { ready, newNative } from './objects.ts';
import { lookupClass, nativeBase } from './typing.ts';

const outermost = (cls: UserClass): UserClass => (cls.outer ? outermost(cls.outer) : cls);

/** Raised in platform code: an uncaught one's stack trace starts with "(System Code)". */
function refused(message: string): ApexException {
  const err = new ApexException('System.TypeException', message);
  err.systemCode = true;
  return err;
}

export function newWithoutArguments(rt: Interpreter, type: ApexType, loc: A.Loc): Value {
  const cls = type.args.length ? undefined : lookupClass(rt, type.name, undefined);
  if (!cls) return newNative(rt, type, [], loc);
  const kind = cls.decl.typeKind;
  if (kind === 'interface' || cls.decl.modifiers.includes('abstract')) throw refused(`${type.name} cannot be constructed`);
  const noArguments = () => refused(`${type.name} does not have a no-arg constructor`);
  if (kind === 'enum') throw noArguments();
  const ctors = cls.decl.constructors;
  // An exception class has the platform's constructors beside its own.
  if (ctors.length && !nativeBase(rt, cls)) {
    const none = ctors.find((c) => !c.params.length);
    if (!none) throw noArguments();
    if (none.modifiers.includes('private')) {
      const caller = rt.frames.at(-1)?.owner;
      if (caller && outermost(caller) === outermost(cls)) throw new NotImplementedError(`Type.newInstance of ${cls.name}, whose constructor is private, from its own class`, loc);
      throw noArguments();
    }
  }
  return newUser(rt, ready(rt, cls), [], loc);
}
