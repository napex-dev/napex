// Interpreter: dispatch — the method a run-time class runs for the overload the checker chose (docs/explanation/design/language.md): overrides and interfaces, never another signature.

import type * as A from '@napex/apex-parser';
import { formatType } from '@napex/apex-model';
import { isStatic, type UserClass } from '@napex/apex-type-checker';
import { lineage } from './classes.ts';
import { apexType } from '../types/typing.ts';
import { Program } from './program.ts';
import { storageKey } from './names.ts';
import { members } from './declarations.ts';
import type { FoundMethod } from './world.ts';

const supertypes = (program: Program, cls: UserClass): UserClass[] => [...lineage(program, cls), ...program.world.table.interfaces(cls)];

export function chosenMethod(program: Program, call: A.Expr): A.MethodDecl | undefined {
  return program.choices.get(call) as A.MethodDecl | undefined;
}

export function chosenConstructor(program: Program, call: A.Expr): A.ConstructorDecl | undefined {
  return program.choices.get(call) as A.ConstructorDecl | undefined;
}

export function declaredIn(program: Program, cls: UserClass, m: A.MethodDecl): FoundMethod | undefined {
  const owner = supertypes(program, cls).find((c) => c.methods.get(m.name.toLowerCase())?.includes(m));
  return owner && { m, owner };
}

function signature(program: Program, m: A.MethodDecl, owner: UserClass): string {
  return m.params.map((p) => formatType(apexType(program, p.type, owner)).toLowerCase()).join(',');
}

export function isVirtual(m: A.MethodDecl, owner: UserClass): boolean {
  if (!m.modifiers.includes('private')) return true;
  return (owner.apiVersion ?? Infinity) <= 60 && ['virtual', 'abstract', 'override'].some((k) => m.modifiers.includes(k));
}

function resolveImplementation(program: Program, cls: UserClass, m: A.MethodDecl): FoundMethod | undefined {
  const declared = declaredIn(program, cls, m);
  if (!declared || isStatic(m) || !isVirtual(m, declared.owner)) return declared;
  const wanted = signature(program, m, declared.owner);
  for (const owner of lineage(program, cls)) {
    const found = owner.methods.get(m.name.toLowerCase())?.find((o) => o === m || (o.params.length === m.params.length && signature(program, o, owner) === wanted));
    if (found) return { m: found, owner };
  }
  return undefined;
}

export function implementation(program: Program, cls: UserClass, m: A.MethodDecl): FoundMethod | undefined {
  const known = program.world.info(cls).implementations;
  let found = known.get(m);
  if (found === undefined) known.set(m, (found = resolveImplementation(program, cls, m) ?? null));
  return found ?? undefined;
}

export function findByArity(program: Program, cls: UserClass, key: string, arity: number): FoundMethod | undefined {
  const known = program.world.info(cls).byArity;
  const signature = `${key}/${arity}`;
  let found = known.get(signature);
  if (found === undefined) {
    found = null;
    for (const owner of lineage(program, cls)) {
      const m = owner.methods.get(key)?.find((o) => o.params.length === arity);
      if (!m) continue;
      found = { m, owner };
      break;
    }
    known.set(signature, found);
  }
  return found ?? undefined;
}

export function fieldKeysOf(program: Program, cls: UserClass): readonly string[] {
  const info = program.world.info(cls);
  return (info.fieldKeys ??= lineage(program, cls).flatMap((owner) =>
    members(owner.decl)
      .filter((m) => !isStatic(m))
      .map((decl) => storageKey({ owner, decl }, cls.name)),
  ));
}

export function staticNamesOf(program: Program, cls: UserClass): readonly string[] {
  return (program.world.info(cls).staticNames ??= members(cls.decl).filter(isStatic).map((m) => m.name));
}
