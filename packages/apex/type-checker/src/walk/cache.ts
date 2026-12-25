// Checker: reusing a loaded class's check across runs of one session — a class is checked again only when a class name it resolved now resolves to other code.

import type * as A from '@napex/apex-parser';
import type { UserClass } from '../classes/classes.ts';
import type { Checker, Choices, CompileProblem, StaticTypes } from '../checker.ts';
import { checkClass } from '../classes/declarations.ts';

interface CheckedClass {
  resolved: Map<string, A.ClassDecl | undefined>;
  problems: CompileProblem[];
}

export class CheckCache {
  readonly types: StaticTypes = new WeakMap();
  readonly choices: Choices = new WeakMap();
  readonly classes = new WeakMap<A.ClassDecl, CheckedClass>();
}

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
