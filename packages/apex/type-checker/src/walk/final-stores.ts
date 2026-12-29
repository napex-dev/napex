// Checker: which statements may store into a final field.

import * as A from '@napex/apex-parser';
import type { Ctx, Checker } from '../checker.ts';
import type { UserClass } from '../classes/classes.ts';

export function refuseFinalStore(ck: Checker, target: A.Expr, ctx: Ctx) {
  const stored = storedField(ck, target, ctx);
  if (!stored || !stored.field.modifiers.includes('final')) return;
  const isStatic = stored.field.modifiers.includes('static');
  const initializing = !!ctx.initializing || ctx.returns === 'initializer';
  const building = initializing || (ctx.returns === 'constructor' && !isStatic);
  if (building && (stored.owner === ctx.owner || !isStatic)) return;
  ck.report(`Final members can only be assigned in their declaration, init blocks, or constructors: ${stored.field.name}`, target.loc);
}

function storedField(ck: Checker, target: A.Expr, ctx: Ctx) {
  if (!ctx.owner) return undefined;
  if (target.kind === 'Name') {
    if (ctx.scope.lookup(target.name)) return undefined;
    for (let outer: UserClass | undefined = ctx.owner; outer; outer = outer.outer) {
      const found = inherited(ck, outer, target.name);
      if (found && (outer === ctx.owner || found.field.modifiers.includes('static'))) return found;
    }
    return undefined;
  }
  if (target.kind !== 'Dot') return undefined;
  if (target.target.kind === 'This') return inherited(ck, ctx.owner, target.name);
  const type = ck.types.get(target.target);
  const cls = type?.kind === 'named' ? type.user : target.target.kind === 'Name' && !type ? ck.table.lookup(target.target.name, ctx.owner) : undefined;
  return cls && inherited(ck, cls, target.name);
}

function inherited(ck: Checker, cls: UserClass, name: string) {
  const key = name.toLowerCase();
  for (let owner: UserClass | undefined = cls; owner; owner = ck.table.superOf(owner)) {
    const field = owner.fields.get(key) ?? owner.properties.get(key);
    if (field) return { owner, field };
  }
  return undefined;
}
