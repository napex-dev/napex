// Interpreter: which native overload a call takes, by the declared (static) types of its arguments where the value alone cannot say: a null, or an Object holding a value that fits another overload.

import { nativeParamRefused, type UserClass } from '@napex/apex-type-checker';
import type { Value } from '@napex/apex-model';
import { typeNames, typeOfRef } from '../program/classes.ts';
import { argumentTypes } from './static-types.ts';
import type { Calling } from '../program/scope.ts';
import { Program } from '../program/program.ts';
import { takes } from '../program/accepts.ts';

export function pickNativeOverload<T extends { params: string[] }>(program: Program, overloads: readonly T[], args: Value[], calling?: Calling): T | undefined {
  const fits = overloads.filter((o) => o.params.length === args.length && o.params.every((p, i) => /^[A-Z]$/.test(p) || takes(program, p, args[i]!)));
  if (fits.length < 2 || !calling) return fits[0];
  const statics = argumentTypes(program, calling, (ref) => typeOfRef(program, ref, calling.owner));
  const names = (cls: UserClass) => typeNames(program, cls);
  const decided = fits.find((o) =>
    o.params.every((p, i) => {
      const declared = statics[i];
      return declared?.kind !== 'named' || !nativeParamRefused(declared, p, args[i] === null, names);
    }),
  );
  return decided ?? fits[0];
}
