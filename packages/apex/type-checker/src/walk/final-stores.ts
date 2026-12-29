// Checker: which statements may store into a final field or property, and into a property with no setter (cases compile/296).

import * as A from '@napex/apex-parser';
import type { Ctx, Checker } from '../checker.ts';
import type { UserClass } from '../classes/classes.ts';

export function refuseStore(ck: Checker, target: A.Expr, ctx: Ctx, alsoReads: boolean) {
  const stored = storedField(ck, target, ctx);
  if (!stored) return;
  const { owner, field } = stored;
  if (field.modifiers.includes('final') && !mayStoreFinal(field, owner, ctx)) {
    return ck.report(`Final members can only be assigned in their declaration, init blocks, or constructors: ${field.name}`, target.loc);
  }
  if (field.kind === 'Property' && (!field.setter || (alsoReads && !field.getter))) ck.report(`Variable is not visible: ${owner.name}.${field.name}`, target.loc);
}

function mayStoreFinal(field: A.FieldDecl | A.PropertyDecl, owner: UserClass, ctx: Ctx): boolean {
  const isStatic = field.modifiers.includes('static');
  const initializing = !!ctx.initializing || ctx.returns === 'initializer';
  const building = initializing || (ctx.returns === 'constructor' && !isStatic);
  if (field.kind === 'Property') return building || !!ctx.accessor;
  return building && (owner === ctx.owner || !isStatic);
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
