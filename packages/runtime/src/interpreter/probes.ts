// Interpreter: probes — what a coverage run's compiled code has in front of what counts, decided at compile time (docs/explanation/design/coverage.md).

import type * as A from '@napex/parser';
import type { Interpreter } from '../interpreter.ts';
import type { Build, Code } from './compiled.ts';
import type { Spot } from './coverage-lines.ts';

/** Records its lines in the run it is given. It holds only places in the source (docs/explanation/design/language.md). */
export type Probe = (rt: Interpreter) => void;

const probeAt = (spots: readonly Spot[]): Probe | undefined => {
  const [only] = spots;
  if (!only) return undefined;
  if (spots.length === 1) return (rt) => rt.hits?.add(only);
  return (rt) => {
    for (const spot of spots) rt.hits?.add(spot);
  };
};

/** The probe of a node; undefined outside a coverage run, and for a node with no line. */
export function probeOf(b: Build, node: object): Probe | undefined {
  const spot = b.marks?.get(node);
  return spot && probeAt([spot]);
}

/**
 * The probe of a name, `.field` or call with the names it is written after: in `Outer.Inner.value` or `String.valueOf(1)`
 * the leading names are types, which nothing evaluates.
 */
export function chainProbe(b: Build, e: A.Expr): Probe | undefined {
  const { marks } = b;
  if (!marks) return undefined;
  const spots: Spot[] = [];
  let at: A.Expr | null = e;
  while (at) {
    const spot = marks.get(at);
    if (spot) spots.push(spot);
    if (at === e && at.kind === 'Call') at = at.target;
    else at = at.kind === 'Dot' ? at.target : null;
  }
  return probeAt(spots);
}

/**
 * The probe of an expression whose line is its own code's: a value's after it, `new` before what it is given. The other
 * expressions with a line probe inside their compiled form, at the point the line runs.
 */
export function probedExpr(b: Build, e: A.Expr, code: Code): Code {
  if (!b.marks) return code;
  switch (e.kind) {
    case 'Literal':
    case 'Name':
    case 'This':
    case 'Super':
    case 'TypeLiteral':
      return after(code, probeOf(b, e));
    case 'New':
    case 'Sosl':
    case 'Unsupported':
      return before(code, probeOf(b, e));
    default:
      return code;
  }
}

type Step =(rt: Interpreter, x: never, y: never) => unknown;

/** `run`, hitting when it has finished without throwing. Without a probe, `run` itself. */
export function after<F extends Step>(run: F, hit: Probe | undefined): F {
  if (!hit) return run;
  return ((rt, x, y) => {
    const v = run(rt, x, y);
    hit(rt);
    return v;
  }) as F;
}

/** `run`, hitting first. Without a probe, `run` itself. */
export function before<F extends Step>(run: F, hit: Probe | undefined): F {
  if (!hit) return run;
  return ((rt, x, y) => {
    hit(rt);
    return run(rt, x, y);
  }) as F;
}
