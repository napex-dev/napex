// The ways into a run: a script, a test method, the jobs it queued and the states carried into the next.

import type * as A from '@napex/apex-parser';
import { type CarriedStates, Run } from '../run/run.ts';
import type { QueuedWork, RunKind, SourceLoc } from '@napex/apex-model';
import { type UserClass, allClasses, buildClass, groupMethods } from '@napex/apex-type-checker';
import { invoke } from '../calls/frames.ts';
import { ready } from '../calls/members.ts';

export function ended(rt: Run, run: RunKind): QueuedWork[] {
  return rt.program.jobs?.ended(rt.context(rt.here), run) ?? [];
}

export function seedStates(rt: Run, states: CarriedStates): void {
  rt.seed(states, () => rt.context(rt.here));
}

export function runAnonymous(rt: Run, unit: A.AnonymousUnit): void {
  rt.anonymous(rt.unitOf(new Map(unit.classes.flatMap((d) => allClasses(buildClass(d)))), groupMethods(unit.methods)), () => {
    try {
      rt.host.script(rt, unit);
    } catch (err) {
      throw rt.located(err, rt.here);
    }
  });
}

export function runEntry(rt: Run, cls: UserClass, m: A.MethodDecl): void {
  rt.at(m.loc);
  invoke(rt, m, [], ready(rt, cls));
}

export function withLoc<T>(rt: Run, loc: SourceLoc, fn: () => T): T {
  const outer = rt.here;
  rt.at(loc);
  try {
    return fn();
  } catch (err) {
    throw rt.located(err, loc);
  } finally {
    rt.at(outer);
  }
}
