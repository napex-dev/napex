// Checker: statements — blocks, local declarations, conditions, assignments.

import { unknownFieldPathStore } from './unknown-names.ts';
import * as A from '@napex/apex-parser';
import { formatStatic, isNamed, type StaticType } from '../types/static-type.ts';
import { shownType } from '../types/conversions.ts';
import { refusedType } from '../types/narrowing.ts';
import { checkDml } from '../database/dml.ts';
import { refuseLoop, soqlAssignment } from '../database/results.ts';
import { labelStore } from '../references/labels.ts';
import { writeable } from './expressions.ts';
import { bitwiseExpr, compoundAssign, walked } from './operands.ts';
import { refuseStore } from './final-stores.ts';
import { Scope, type Ctx, Checker } from '../checker.ts';
import { refuseReservedName } from '../classes/reserved-names.ts';
import { modifierProblems } from '../classes/modifiers.ts';
import { checkAnnotations } from '../classes/annotations.ts';

export function block(ck: Checker, b: A.Block, ctx: Ctx, sameScope = false) {
  const inner = sameScope ? ctx : { ...ctx, scope: new Scope(ctx.scope) };
  const judged = ctx.owner && (ctx.owner.apiVersion ?? UNREACHABLE_SINCE) >= UNREACHABLE_SINCE;
  b.stmts.forEach((s, i) => {
    stmt(ck, s, inner);
    if (judged && i && exits(b.stmts[i - 1]!)) ck.report('Unreachable statement', s.loc);
  });
}

const UNREACHABLE_SINCE = 42;

export function exits(s: A.Stmt): boolean {
  switch (s.kind) {
    case 'Return':
    case 'Throw':
      return true;
    case 'Block':
      return s.stmts.some(exits);
    case 'If':
      return !!s.else && exits(s.then) && exits(s.else);
    case 'Switch':
      return !!s.else && exits(s.else) && s.whens.every((w) => exits(w.body));
    case 'Try':
      return exits(s.body) && s.catches.every((c) => exits(c.body));
    default:
      return false;
  }
}

function looped(ck: Checker, s: A.Stmt, ctx: Ctx) {
  nested(ck, s, { ...ctx, loop: true });
}

function nested(ck: Checker, s: A.Stmt, ctx: Ctx) {
  stmt(ck, s, { ...ctx, scope: new Scope(ctx.scope) });
}

function stmt(ck: Checker, s: A.Stmt, ctx: Ctx): void {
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
      return looped(ck, s.body, ctx);
    case 'For': {
      const loop = { ...ctx, scope: new Scope(ctx.scope) };
      if (Array.isArray(s.init)) s.init.forEach((e) => ck.expr(e, loop));
      else if (s.init) locals(ck, s.init, loop);
      if (s.cond) condition(ck, s.cond, loop);
      s.update.forEach((e) => ck.expr(e, loop));
      return looped(ck, s.body, loop);
    }
    case 'ForEach': {
      const iterated = ck.expr(s.iterable, ctx);
      const loop = { ...ctx, scope: new Scope(ctx.scope) };
      refuseReservedName(ck, s.name, { ...s.loc, line: s.nameLine });
      const variable = ck.resolveRef(s.type, ctx.owner);
      if (!ctx.scope.topLevel) refuseShadowing(ck, ctx.scope, s.name, s.loc);
      refuseLoop(ck, s.iterable, iterated, variable, s.loc);
      loop.scope.declare(s.name, variable);
      return looped(ck, s.body, loop);
    }
    case 'Return':
      return returned(ck, s, ctx);
    case 'Throw':
      if (s.value) ck.expr(s.value, ctx);
      return;
    case 'Try':
      block(ck, s.body, ctx);
      const caught: string[] = [];
      for (const c of s.catches) {
        const scope = new Scope(ctx.scope);
        refuseReservedName(ck, c.name, c.loc);
        if (!ctx.scope.topLevel) refuseShadowing(ck, ctx.scope, c.name, c.loc);
        const type = ck.resolveRef(c.type, ctx.owner);
        refuseCaughtTwice(ck, type, caught, c.loc);
        scope.declare(c.name, type);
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
        if (isNamed(switched, declared.kind === 'named' ? declared.name : '')) ck.report(`${w.typed.type.name} in the when expression is already matching the switch expression type`, w.loc);
        const scope = new Scope(ctx.scope);
        scope.declare(w.typed.name, declared);
        block(ck, w.body, { ...ctx, scope });
      }
      if (s.else) block(ck, s.else, ctx);
      return;
    case 'Dml':
      checkDml(ck, s, ctx);
      return;
    case 'RunAs':
      return runAs(ck, s, ctx);
    case 'Break':
    case 'Continue':
      if (ctx.owner && !ctx.loop) ck.report(`${s.kind} statement must be in loop`, s.loc);
      return;
    case 'Unsupported':
      return;
  }
}

const REFUSED_RETURN_VALUE = {
  constructor: 'Constructors must not return a value',
  initializer: 'Return must be called from a method',
  trigger: 'Trigger bodies must not return a value',
} as const;

function returned(ck: Checker, s: Extract<A.Stmt, { kind: 'Return' }>, ctx: Ctx) {
  const type = s.value && ck.expr(s.value, ctx);
  const to = ctx.returns;
  if (!to) return;
  if (!s.value) {
    if (typeof to === 'object' && to.kind === 'named') ck.report(`Missing return statement required return type: ${formatStatic(to)}`, s.loc);
  } else if (typeof to === 'string') ck.report(REFUSED_RETURN_VALUE[to], s.loc);
  else if (to.kind === 'void') ck.report('Void method must not return a value', s.loc);
  else {
    const from = refusedType(ck, s.value, type!, to);
    if (from) ck.report(`Illegal conversion from ${shownType(ck, from)} to ${shownType(ck, to)}`, s.loc);
    soqlAssignment(ck, s.value, to, s.loc, 'conversion');
  }
}

function locals(ck: Checker, s: A.LocalVarDecl, ctx: Ctx) {
  const type = ck.resolveRef(s.type, ctx.owner);
  if (ctx.owner && s.annotations) checkAnnotations(ck, ctx.owner, { kind: 'locals', annotations: s.annotations }, s.loc);
  if (ctx.owner && s.modifiers) for (const p of modifierProblems({ kind: 'locals', modifiers: s.modifiers, annotations: s.annotations })) ck.report(p.message, s.loc);
  for (const d of s.decls) {
    if (d.init) initialValue(ck, d.init, type, d.loc, ctx);
    refuseShadowing(ck, ctx.scope, d.name, d.loc);
    refuseReservedName(ck, d.name, d.loc);
    ctx.scope.declare(d.name, type);
  }
}

function refuseShadowing(ck: Checker, scope: Scope, name: string, loc: A.Loc) {
  if (scope.shadows(name)) ck.report(`Duplicate ${scope.topLevel ? 'field' : 'variable'}: ${name}`, loc);
}

function refuseCaughtTwice(ck: Checker, type: StaticType, caught: string[], loc: A.Loc) {
  const native = type.kind === 'named' && !type.user ? ck.natives.findClass(type.name) : undefined;
  if (!native) return;
  if (ck.natives.lineage(native).some((c) => caught.includes(c.name))) ck.report(`Exception type already caught: System.${native.name}`, loc);
  caught.push(native.name);
}

export function initialValue(ck: Checker, value: A.Expr, to: StaticType, loc: A.Loc, ctx: Ctx) {
  storedValue(ck, value, ck.expr(value, ctx), to, loc);
  soqlAssignment(ck, value, to, loc);
}

export function condition(ck: Checker, e: A.Expr, ctx: Ctx) {
  const [t, sound] = walked(ck, () => ck.expr(e, ctx));
  if (sound && (t.kind === 'null' || (t.kind === 'named' && !isNamed(t, 'Boolean')))) ck.report(`Condition expression must be of type Boolean: ${shownType(ck, t)}`, e.loc);
}

export function storedValue(ck: Checker, value: A.Expr, type: StaticType, to: StaticType, loc: A.Loc) {
  const from = refusedType(ck, value, type, to);
  if (from) ck.report(`Illegal assignment from ${shownType(ck, from)} to ${shownType(ck, to)}`, loc);
}

function runAs(ck: Checker, s: A.RunAsStmt, ctx: Ctx) {
  const types = s.args.map((e) => ck.expr(e, ctx));
  const only = types[0];
  const ok = types.length === 1 && only!.kind !== 'null' && (only!.kind === 'unknown' || isNamed(only!, 'User') || isNamed(only!, 'Version') || isNamed(only!, 'System.Version'));
  if (!ok) ck.report("runAs requires a single argument of type 'User' or 'Version'", s.loc);
  block(ck, s.body, ctx);
}

export function assignExpr(ck: Checker, e: Extract<A.Expr, { kind: 'Assign' }>, ctx: Ctx): StaticType {
  if (e.op === '=') ck.stored.add(e.target);
  else if (e.target.kind === 'Dot') unknownFieldPathStore(ck, e.target, ctx);
  const to = ck.expr(e.target, ctx);
  refuseStore(ck, e.target, ctx, e.op !== '=');
  labelStore(ck, e.target, ctx);
  const arithmetic = A.arithmeticOfAssign(e.op);
  if (arithmetic) return compoundAssign(ck, e, arithmetic, to, ctx);
  const stored = e.target.kind !== 'Dot' || writeable(ck, ck.types.get(e.target.target), e.target.name, e.target.loc, ctx);
  const from = ck.expr(e.value, ctx);
  if (!stored) return to;
  if (e.op === '=') {
    storedValue(ck, e.value, from, to, e.value.loc);
    soqlAssignment(ck, e.value, to, e.value.loc);
  } else {
    const bit = A.bitwiseOfAssign(e.op);
    if (bit) storedValue(ck, e, bitwiseExpr(ck, e.loc, true, bit, to, from), to, e.value.loc);
  }
  return to;
}
