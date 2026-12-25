// Interpreter: what `new` with no arguments does on a user class: whether it can, and whether it runs code of the class (ProgramPort.construction).

import type { Run } from '../run/run.ts';
import type { ApexType } from '@napex/apex-model';
import type { ProgramPort } from '@napex/apex-model/host';
import { lineage, lookupClass } from '../program/classes.ts';
import { ready } from './members.ts';

export function constructionOf(rt: Run, type: ApexType): ReturnType<ProgramPort['construction']> {
  const cls = type.args.length ? undefined : lookupClass(rt.program, type.name, undefined);
  if (!cls || cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract')) return 'impossible';
  const own = cls.decl.constructors;
  if (own.length && !own.some((c) => !c.params.length)) return 'impossible';
  const runs = lineage(rt.program, ready(rt, cls)).some((c) => c.decl.constructors.length || c.decl.initializers.some((i) => !i.static));
  return runs ? 'runsCode' : 'plain';
}
