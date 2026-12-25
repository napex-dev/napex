// Interpreter: Type.newInstance — what the org makes without arguments and what it refuses (case tests/Tst_TypeNewInstance).

import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, type ApexType, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { newUser } from './construct.ts';
import { ready } from './members.ts';
import { newNative } from './native-objects.ts';
import { lookupClass, nativeBase } from '../program/classes.ts';

const outermost = (cls: UserClass): UserClass => (cls.outer ? outermost(cls.outer) : cls);

function refused(message: string): ApexException {
  const err = new ApexException('System.TypeException', message);
  err.systemCode = true;
  return err;
}

export function newWithoutArguments(rt: Run, type: ApexType, loc: A.Loc): Value {
  const cls = type.args.length ? undefined : lookupClass(rt.program, type.name, undefined);
  if (!cls) return newNative(rt, type, [], loc);
  const kind = cls.decl.typeKind;
  if (kind === 'interface' || cls.decl.modifiers.includes('abstract')) throw refused(`${type.name} cannot be constructed`);
  const noArguments = () => refused(`${type.name} does not have a no-arg constructor`);
  if (kind === 'enum') throw noArguments();
  const ctors = cls.decl.constructors;
  if (ctors.length && !nativeBase(rt.program, cls)) {
    const none = ctors.find((c) => !c.params.length);
    if (!none) throw noArguments();
    if (none.modifiers.includes('private')) {
      const caller = rt.currentClass();
      if (caller && outermost(caller) === outermost(cls)) throw new NotImplementedError(`Type.newInstance of ${cls.name}, whose constructor is private, from its own class`, loc);
      throw noArguments();
    }
  }
  return newUser(rt, ready(rt, cls), [], loc);
}
