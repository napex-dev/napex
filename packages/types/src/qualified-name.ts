// The dotted name an expression spells, shared by the checker and the interpreter.

import type * as A from '@napex/parser';

/** `System.Math` → "System.Math"; anything that is not a plain dotted name → null. */
export function qualifiedName(e: A.Expr): string | null {
  if (e.kind === 'Name') return e.name;
  if (e.kind === 'Dot' && !e.safe) {
    const left = qualifiedName(e.target);
    return left && `${left}.${e.name}`;
  }
  return null;
}
