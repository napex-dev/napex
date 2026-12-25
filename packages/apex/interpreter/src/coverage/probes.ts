// Interpreter: probes — what a coverage run's compiled code has in front of what counts, decided at compile time (docs/explanation/design/coverage.md).

import type { Run, Code, Probe } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import type { Build } from '../program/scope.ts';
import type { Spot } from './coverage-lines.ts';

const probeAt = (spots: readonly Spot[]): Probe | undefined => {
  const [only] = spots;
  if (!only) return undefined;
  if (spots.length === 1) return (rt) => rt.hits?.add(only);
  return (rt) => {
    for (const spot of spots) rt.hits?.add(spot);
  };
};

export function probeOf(b: Build, node: object): Probe | undefined {
  const spot = b.marks?.get(node);
  return spot && probeAt([spot]);
}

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
    case 'Unsupported':
      return before(code, probeOf(b, e));
    case 'Sosl':
      return before(code, probeAt([e, ...e.boundNames].flatMap((node) => b.marks!.get(node) ?? [])));
    case 'Update':
      return after(code, probeOf(b, e));
    default:
      return code;
  }
}

type Step =(rt: Run, x: never, y: never) => unknown;

export function after<F extends Step>(run: F, hit: Probe | undefined): F {
  if (!hit) return run;
  return ((rt, x, y) => {
    const v = run(rt, x, y);
    hit(rt);
    return v;
  }) as F;
}

export function before<F extends Step>(run: F, hit: Probe | undefined): F {
  if (!hit) return run;
  return ((rt, x, y) => {
    hit(rt);
    return run(rt, x, y);
  }) as F;
}
