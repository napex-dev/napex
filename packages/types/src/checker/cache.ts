// Checker: reusing a loaded class's check across runs of one session — a class is checked again only when a class name it resolved now resolves to other code.

import type * as A from '@napex/parser';
import type { UserClass } from '../classes.ts';
import type { Checker, Choices, CompileProblem, StaticTypes } from '../checker.ts';
import { checkClass } from './declarations.ts';

/** What checking a class found, and what the result rests on. */
interface CheckedClass {
  /** Every class name the check resolved among the loaded classes, lowercase, with the declaration it found (or none). */
  resolved: Map<string, A.ClassDecl | undefined>;
  problems: CompileProblem[];
}

/**
 * The checks of loaded classes, kept between the runs of one session (one project, one mirror, one set of plugins).
 * It relies on a file being parsed once per process, so a class is the same declaration in every run, and on
 * one run at a time: the static types and overload choices of all runs live in `types` and `choices`, where a class checked again overwrites its own.
 */
export class CheckCache {
  readonly types: StaticTypes = new WeakMap();
  readonly choices: Choices = new WeakMap();
  readonly classes = new WeakMap<A.ClassDecl, CheckedClass>();
}

/** Checks a top-level loaded class, or takes the check kept for it when everything it resolved is as it was. */
export function checkLoadedClass(ck: Checker, cls: UserClass): void {
  const cache = ck.cache;
  if (!cache) return checkClass(ck, cls, true, false);
  const held = cache.classes.get(cls.decl);
  if (held && unchanged(ck, held)) {
    ck.problems.push(...held.problems);
    return;
  }
  const resolved = new Map<string, A.ClassDecl | undefined>();
  const before = ck.problems.length;
  ck.table.resolved = resolved;
  try {
    checkClass(ck, cls, true, false);
  } finally {
    ck.table.resolved = undefined;
  }
  cache.classes.set(cls.decl, { resolved, problems: ck.problems.slice(before) });
}

function unchanged(ck: Checker, held: CheckedClass): boolean {
  for (const [key, decl] of held.resolved) if (ck.table.loaded.get(key)?.decl !== decl) return false;
  return true;
}
