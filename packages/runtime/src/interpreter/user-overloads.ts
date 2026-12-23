// Interpreter: user overloads the checker left undecided — chosen from the run-time values and what is known of the declared types (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import { NotImplementedError, type Value } from '@napex/plugin-api';
import { chooseOverload, type UserClass } from '@napex/types';
import { Interpreter, type FoundMethod } from '../interpreter.ts';
import { lineage } from './classes.ts';
import { argumentTypes, type Calling } from './static-types.ts';
import { fitsTypeArgs, mostSpecificOverload, ruleType, runtimeView } from './specificity.ts';

/**
 * A method of `cls` or its nearest superclass whose parameters accept the
 * arguments, so a subclass `f(String)` does not hide an inherited `f(Integer)`.
 * If no level's types fit, the nearest arity match is used.
 */
export function findMethod(rt: Interpreter, cls: UserClass, name: string, args: Value[], calling?: Calling): FoundMethod | undefined {
  const key = name.toLowerCase();
  let byArity: FoundMethod | undefined;
  for (const owner of lineage(rt, cls)) {
    const overloads = owner.methods.get(key);
    if (!overloads) continue;
    const sameArity = overloads.filter((o) => o.params.length === args.length);
    const fits = sameArity.filter((o) => o.params.every((p, i) => rt.accepts(p.type.name, args[i]!)));
    if (fits.length > 1) return { m: amongFits(rt, fits, args, calling), owner };
    if (fits[0]) return { m: fits[0], owner };
    if (!byArity && sameArity.length === 1) byArity = { m: sameArity[0]!, owner };
  }
  return byArity;
}

/** The nearest method of the lowercase name with that many parameters, such as an `equals` or `tostring` override. */
export function findByArity(rt: Interpreter, cls: UserClass, key: string, arity: number): FoundMethod | undefined {
  const known = rt.world.info(cls).byArity;
  const signature = `${key}/${arity}`;
  let found = known.get(signature);
  if (found === undefined) {
    found = null;
    for (const owner of lineage(rt, cls)) {
      const m = owner.methods.get(key)?.find((o) => o.params.length === arity);
      if (!m) continue;
      found = { m, owner };
      break;
    }
    known.set(signature, found);
  }
  return found ?? undefined;
}

/** The constructor or script method whose parameters accept the arguments. */
export function pickBest<T extends { params: A.Param[]; loc: A.Loc }>(rt: Interpreter, overloads: T[], args: Value[], calling?: Calling): T | undefined {
  const byArity = overloads.filter((o) => o.params.length === args.length);
  if (byArity.length <= 1) return byArity[0];
  const fits = byArity.filter((o) => o.params.every((p, i) => rt.accepts(p.type.name, args[i]!)));
  if (fits.length > 1) return amongFits(rt, fits, args, calling);
  return fits[0];
}

/**
 * One of several overloads that all accept the values: by the type arguments the values carry, then by the shared rules over the
 * declared types, then by the overload whose parameters name the values' own types (`f(String)` over `f(Id)` for a String, case
 * objects/030), then by the most specific signature, which is how the platform calling back with no call site picks a batch's execute.
 */
function amongFits<T extends { params: A.Param[]; loc: A.Loc }>(rt: Interpreter, fits: T[], args: Value[], calling: Calling | undefined): T {
  const deep = fits.filter((o) => o.params.every((p, i) => fitsTypeArgs(rt, p.type, args[i]!)));
  if (deep.length === 1) return deep[0]!;
  const candidates = deep.length ? deep : fits;
  const declared = calling && argumentTypes(rt, calling);
  const statics = args.map((_, i) => {
    const t = declared?.[i];
    return t === undefined ? undefined : t === 'null' ? null : ruleType(t);
  });
  const byDeclared = chooseOverload(candidates, (o) => o.params.map((p) => p.type), statics, runtimeView(rt));
  if (byDeclared) return byDeclared;
  const own = candidates.filter((o) => o.params.every((p, i) => args[i] === null || args[i]!.t === 'Ref' || p.type.name.toLowerCase().replace(/^(system|schema)\./, '') === args[i]!.t.toLowerCase()));
  if (own.length === 1) return own[0]!;
  const specific = mostSpecificOverload(rt, candidates);
  if (specific) return specific;
  throw new NotImplementedError('overload resolution between several matching signatures', fits[0]!.loc);
}
