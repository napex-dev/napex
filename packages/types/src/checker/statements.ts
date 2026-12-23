// Checker: statements — blocks, local declarations, conditions, assignments.

import * as A from '@napex/parser';
import { formatStatic, isNamed, isPrimitive, type StaticType } from '../static-type.ts';
import { checkCustomMetadataDml } from './dml.ts';
import { soqlListAssignment } from './soql.ts';
import { labelStore } from './labels.ts';
import { bitwiseType, writeable } from './expressions.ts';
import { Scope, type Ctx, Checker } from '../checker.ts';

export function block(ck: Checker, b: A.Block, ctx: Ctx, sameScope = false) {
  const inner = sameScope ? ctx : { ...ctx, scope: new Scope(ctx.scope) };
  for (const s of b.stmts) stmt(ck, s, inner);
}

export function nested(ck: Checker, s: A.Stmt, ctx: Ctx) {
  stmt(ck, s, { ...ctx, scope: new Scope(ctx.scope) });
}

export function stmt(ck: Checker, s: A.Stmt, ctx: Ctx): void {
  switch (s.kind) {
    case 'Block':
      return block(ck, s, ctx);
    case 'LocalVar':
      return locals(ck, s, ctx);
    case 'ExprStmt':
      ck.expr(s.expr, ctx);
      return;
    case 'If':
      condition(ck, s.cond, ctx);
      nested(ck, s.then, ctx);
      if (s.else) nested(ck, s.else, ctx);
      return;
    case 'While':
    case 'DoWhile':
      condition(ck, s.cond, ctx);
      return nested(ck, s.body, ctx);
    case 'For': {
      const loop = { ...ctx, scope: new Scope(ctx.scope) };
      if (Array.isArray(s.init)) s.init.forEach((e) => ck.expr(e, loop));
      else if (s.init) locals(ck, s.init, loop);
      if (s.cond) condition(ck, s.cond, loop);
      s.update.forEach((e) => ck.expr(e, loop));
      return nested(ck, s.body, loop);
    }
    case 'ForEach': {
      ck.expr(s.iterable, ctx);
      const loop = { ...ctx, scope: new Scope(ctx.scope) };
      loop.scope.declare(s.name, ck.resolveRef(s.type, ctx.owner));
      return nested(ck, s.body, loop);
    }
    case 'Return':
    case 'Throw':
      if (s.value) ck.expr(s.value, ctx);
      return;
    case 'Try':
      block(ck, s.body, ctx);
      for (const c of s.catches) {
        const scope = new Scope(ctx.scope);
        scope.declare(c.name, ck.resolveRef(c.type, ctx.owner));
        block(ck, c.body, { ...ctx, scope });
      }
      if (s.finally) block(ck, s.finally, ctx);
      return;
    case 'Switch':
      const switched = ck.expr(s.value, ctx);
      for (const w of s.whens) {
        if (!w.typed) {
          block(ck, w.body, ctx);
          continue;
        }
        const declared = ck.resolveRef(w.typed.type, ctx.owner);
        // Case ops/105: a when type equal to the expression's type is refused.
        if (isNamed(switched, declared.kind === 'named' ? declared.name : '')) ck.report(`${w.typed.type.name} in the when expression is already matching the switch expression type`, w.loc);
        const scope = new Scope(ctx.scope);
        scope.declare(w.typed.name, declared);
        block(ck, w.body, { ...ctx, scope });
      }
      if (s.else) block(ck, s.else, ctx);
      return;
    case 'Dml':
      checkCustomMetadataDml(ck, s.op, ck.expr(s.value, ctx), s.loc);
      if (s.others) ck.expr(s.others, ctx);
      return;
    case 'RunAs':
      return runAs(ck, s, ctx);
    case 'Break':
    case 'Continue':
    case 'Unsupported':
      return;
  }
}

export function locals(ck: Checker, s: A.LocalVarDecl, ctx: Ctx) {
  const type = ck.resolveRef(s.type, ctx.owner);
  for (const d of s.decls) {
    if (d.init) {
      assignment(ck, ck.expr(d.init, ctx), type, d.init.loc);
      soqlListAssignment(ck, d.init, type, d.init.loc);
    }
    // Top-level script locals are fields of the anonymous block (types/011, 029).
    if (ctx.scope.has(d.name)) ck.report(`Duplicate ${ctx.scope.topLevel ? 'field' : 'variable'}: ${d.name}`, d.loc);
    ctx.scope.declare(d.name, type);
  }
}

/** types/013 */
export function condition(ck: Checker, e: A.Expr, ctx: Ctx) {
  const t = ck.expr(e, ctx);
  if (isPrimitive(t) && t.name !== 'Boolean') ck.report(`Condition expression must be of type Boolean: ${t.name}`, e.loc);
}

/** types/012 */
export function assignment(ck: Checker, from: StaticType, to: StaticType, loc: A.Loc) {
  if (ck.assignable(from, to) === 'no') ck.report(`Illegal assignment from ${formatStatic(from)} to ${formatStatic(to)}`, loc);
}

/** cases userinfo/003-005: the argument is one User (or Version). */
export function runAs(ck: Checker, s: A.RunAsStmt, ctx: Ctx) {
  const types = s.args.map((e) => ck.expr(e, ctx));
  const only = types[0];
  const ok = types.length === 1 && only!.kind !== 'null' && (only!.kind === 'unknown' || isNamed(only!, 'User') || isNamed(only!, 'Version'));
  if (!ok) ck.report("runAs requires a single argument of type 'User' or 'Version'", s.loc);
  block(ck, s.body, ctx);
}

/** `target = value` and its compound forms: the target is writable, the value fits it. */
export function assignExpr(ck: Checker, e: Extract<A.Expr, { kind: 'Assign' }>, ctx: Ctx): StaticType {
  const to = ck.expr(e.target, ctx);
  labelStore(ck, e.target, ctx);
  if (e.target.kind === 'Dot') writeable(ck, ck.types.get(e.target.target), e.target.name, e.target.loc, ctx);
  const from = ck.expr(e.value, ctx);
  if (e.op === '=') {
    assignment(ck, from, to, e.value.loc);
    soqlListAssignment(ck, e.value, to, e.value.loc);
  } else {
    const bit = A.bitwiseOfAssign(e.op);
    if (bit) assignment(ck, bitwiseType(bit, to, from), to, e.value.loc);
  }
  return to;
}
