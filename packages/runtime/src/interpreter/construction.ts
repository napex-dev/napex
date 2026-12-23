// Interpreter: what `new` with no arguments does on a user class: whether it can, and whether it runs code of the class (NativeContext.construction).

import type { ApexType, NativeContext } from '@napex/plugin-api';
import type { Interpreter } from '../interpreter.ts';
import { lineage, lookupClass } from './typing.ts';
import { ready } from './objects.ts';

export function constructionOf(rt: Interpreter, type: ApexType): ReturnType<NonNullable<NativeContext['construction']>> {
  const cls = type.args.length ? undefined : lookupClass(rt, type.name, undefined);
  if (!cls || cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract')) return 'impossible';
  const own = cls.decl.constructors;
  if (own.length && !own.some((c) => !c.params.length)) return 'impossible';
  const runs = lineage(rt, ready(rt, cls)).some((c) => c.decl.constructors.length || c.decl.initializers.some((i) => !i.static));
  return runs ? 'runsCode' : 'plain';
}
