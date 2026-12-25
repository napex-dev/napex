// Interpreter: user overloads the checker left undecided — chosen from the run-time values and what is known of the declared types (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import { NotImplementedError, type Value } from '@napex/apex-model';
import { UNKNOWN, chooseOverload, type UserClass } from '@napex/apex-type-checker';
import type { FoundMethod } from '../program/world.ts';
import { lineage, lookupClass, typeOfRef } from '../program/classes.ts';
import { argumentTypes } from './static-types.ts';
import type { Calling } from '../program/scope.ts';
import { fitsTypeArgs, mostSpecificOverload, paramTypes, subtypes } from './specificity.ts';
import { Program } from '../program/program.ts';
import { takes } from '../program/accepts.ts';

function takesAll(program: Program, params: readonly A.Param[], args: Value[], owner: UserClass | undefined): boolean {
  return params.every((p, i) => {
    const v = args[i]!;
    return takes(program, v?.t === 'Ref' ? (lookupClass(program, p.type.name, owner)?.name ?? p.type.name) : p.type.name, v);
  });
}

export function findMethod(program: Program, cls: UserClass, name: string, args: Value[], calling?: Calling): FoundMethod | undefined {
  const key = name.toLowerCase();
  let byArity: FoundMethod | undefined;
  for (const owner of lineage(program, cls)) {
    const overloads = owner.methods.get(key);
    if (!overloads) continue;
    const sameArity = overloads.filter((o) => o.params.length === args.length);
    const fits = sameArity.filter((o) => takesAll(program, o.params, args, owner));
    if (fits.length > 1) return { m: amongFits(program, fits, args, calling, owner), owner };
    if (fits[0]) return { m: fits[0], owner };
    if (!byArity && sameArity.length === 1) byArity = { m: sameArity[0]!, owner };
  }
  return byArity;
}

export function pickBest<T extends { params: A.Param[]; loc: A.Loc }>(program: Program, overloads: readonly T[], args: Value[], calling: Calling | undefined, owner: UserClass | undefined): T | undefined {
  const byArity = overloads.filter((o) => o.params.length === args.length);
  if (byArity.length <= 1) return byArity[0];
  const fits = byArity.filter((o) => takesAll(program, o.params, args, owner));
  if (fits.length > 1) return amongFits(program, fits, args, calling, owner);
  return fits[0];
}

function amongFits<T extends { params: A.Param[]; loc: A.Loc }>(program: Program, fits: T[], args: Value[], calling: Calling | undefined, owner: UserClass | undefined): T {
  const deep = fits.filter((o) => o.params.every((p, i) => fitsTypeArgs(program, p.type, args[i]!)));
  if (deep.length === 1) return deep[0]!;
  const candidates = deep.length ? deep : fits;
  const declared = calling ? argumentTypes(program, calling, (ref) => typeOfRef(program, ref, calling.owner)) : args.map(() => UNKNOWN);
  const byDeclared = chooseOverload(candidates, (o) => paramTypes(program, o, owner), declared, subtypes(program));
  if (byDeclared) return byDeclared;
  const own = candidates.filter((o) => o.params.every((p, i) => args[i] === null || args[i]!.t === 'Ref' || p.type.name.toLowerCase().replace(/^(system|schema)\./, '') === args[i]!.t.toLowerCase()));
  if (own.length === 1) return own[0]!;
  const specific = mostSpecificOverload(program, candidates, owner);
  if (specific) return specific;
  throw new NotImplementedError('overload resolution between several matching signatures', fits[0]!.loc);
}
