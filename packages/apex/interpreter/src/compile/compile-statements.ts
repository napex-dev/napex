// Interpreter: compiling statements — blocks, local variables, loops, try, switch, and how each ends (docs/explanation/design/language.md).

import { type Frame, Names, type Build } from '../program/scope.ts';
import { type Run, BREAK, NORMAL, RETURN, type Completion, type Exec } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, nullPointer, ref, type Value } from '@napex/apex-model';
import { compileExpr, compileStmt } from './compile.ts';
import { enumConstant, literal, typeOf } from '../operators/literals.ts';
import { isUncatchable } from '../run/catchable.ts';
import { isNumber, looseEquals } from '../operators/ops.ts';
import { instanceCall } from './call-sites.ts';
import { inOrder, innerBlock, linked } from './compiled.ts';
import { testCode } from './compile-operators.ts';
import { converter, slotConverter } from '../types/convert.ts';
import { loopVariable } from '../coverage/coverage-lines.ts';
import { after, before, probeOf } from '../coverage/probes.ts';
import { catchClause, throwValue } from '../run/exceptions.ts';
import { truthy } from '../operators/value-semantics.ts';
import { checkStop } from '../run/stop.ts';
import { conforms, requireType } from '../types/typing.ts';

export const block = (b: Build, s: A.Block): Exec => before(inSequence(innerBlock(b), s.stmts), probeOf(b, s));

export function probedStmt(b: Build, s: A.Stmt, run: Exec): Exec {
  const atStart = s.kind === 'Break' || s.kind === 'Continue' || s.kind === 'Try' || s.kind === 'Unsupported' || (s.kind === 'Return' && !s.value);
  return atStart ? before(run, probeOf(b, s)) : run;
}

function inSequence(b: Build, stmts: readonly A.Stmt[]): Exec {
  const runs = inOrder(b, stmts, compileStmt);
  const [one, two] = runs;
  switch (runs.length) {
    case 0:
      return () => NORMAL;
    case 1:
      return one!;
    case 2:
      return (rt, f) => one!(rt, f) || two!(rt, f);
    default:
      return (rt, f) => {
        for (let i = 0; i < runs.length; i++) {
          const done = runs[i]!(rt, f);
          if (done !== NORMAL) return done;
        }
        return NORMAL;
      };
  }
}

export function localVar(b: Build, s: A.LocalVarDecl): Exec {
  const known = linked(b, (program, owner) => (requireType(program, s.type, owner), true));
  const conv = slotConverter(s.type);
  const vars = s.decls.map((d) => {
    const value = d.init && compileExpr({ ...b }, d.init);
    const hit = probeOf(b, d);
    const init = hit ? after(value ?? (() => null), hit) : value;
    b.names = new Names(b.names);
    return { init, slot: b.names.declare(d.name, s.type).slot };
  });
  const [only] = vars;
  if (vars.length === 1 && only!.init) {
    const { init, slot } = only!;
    return (rt, f) => {
      rt.at(s.loc);
      known(rt, f);
      const v = init!(rt, f);
      rt.at(s.loc);
      f.locals[slot] = conv(rt.program, v, f.owner);
      return NORMAL;
    };
  }
  return (rt, f) => {
    rt.at(s.loc);
    known(rt, f);
    for (const { init, slot } of vars) {
      const v = init ? init(rt, f) : null;
      rt.at(s.loc);
      f.locals[slot] = conv(rt.program, v, f.owner);
    }
    return NORMAL;
  };
}

export function ifStmt(b: Build, s: A.IfStmt): Exec {
  const cond = after(testCode(b, s.cond, s.loc), probeOf(b, s));
  const then = compileStmt(innerBlock(b), s.then);
  if (!s.else) return (rt, f) => (cond(rt, f) ? then(rt, f) : NORMAL);
  const otherwise = compileStmt(innerBlock(b), s.else);
  return (rt, f) => (cond(rt, f) ? then(rt, f) : otherwise(rt, f));
}

export function whileStmt(b: Build, s: A.WhileStmt): Exec {
  const cond = testCode(b, s.cond, s.loc);
  const body = before(compileStmt(innerBlock(b), s.body), probeOf(b, s));
  return (rt, f) => {
    while (cond(rt, f)) {
      checkStop();
      const done = body(rt, f);
      if (done === BREAK) break;
      if (done === RETURN) return RETURN;
    }
    return NORMAL;
  };
}

export function doWhile(b: Build, s: A.DoWhileStmt): Exec {
  const cond = testCode(b, s.cond, s.loc);
  const body = compileStmt(innerBlock(b), s.body);
  return (rt, f) => {
    do {
      checkStop();
      const done = body(rt, f);
      if (done === BREAK) break;
      if (done === RETURN) return RETURN;
    } while (cond(rt, f));
    return NORMAL;
  };
}

export function forStmt(outer: Build, s: A.ForStmt): Exec {
  const b = innerBlock(outer);
  const init = Array.isArray(s.init) ? s.init.map((e) => compileExpr(b, e)) : s.init ? [localVar(b, s.init)] : [];
  const cond = s.cond ? testCode(b, s.cond, s.loc) : () => true;
  const update = s.update.map((e) => compileExpr(b, e));
  const body = compileStmt(innerBlock(b), s.body);
  return (rt, f) => {
    for (const start of init) start(rt, f);
    while (cond(rt, f)) {
      checkStop();
      const done = body(rt, f);
      if (done === BREAK) break;
      if (done === RETURN) return RETURN;
      for (let i = 0; i < update.length; i++) update[i]!(rt, f);
    }
    return NORMAL;
  };
}

export function returnStmt(b: Build, s: A.ReturnStmt): Exec {
  const value = s.value && after(compileExpr(b, s.value), probeOf(b, s));
  return (rt, f) => ((f.ret = value ? value(rt, f) : null), RETURN);
}

export function throwStmt(b: Build, s: A.ThrowStmt): Exec {
  const value = after(compileExpr(b, s.value), probeOf(b, s));
  return (rt, f) => {
    const v = value(rt, f);
    rt.at(s.loc);
    throw throwValue(rt, v, s.loc);
  };
}

export function forEach(outer: Build, s: A.ForEachStmt): Exec {
  const iterable = after(after(compileExpr(outer, s.iterable), probeOf(outer, s)), probeOf(outer, loopVariable(s)));
  const b = innerBlock(outer);
  const { slot } = b.names.declare(s.name, s.type);
  const conv = converter(s.type.name);
  const body = compileStmt(innerBlock(b), s.body);
  const iterator = instanceCall('iterator', 0, s.loc);
  const hasNext = instanceCall('hasNext', 0, s.loc);
  const next = instanceCall('next', 0, s.loc);
  const nullIsEmpty = s.iterable.kind === 'Call' && s.iterable.name.toLowerCase() === 'getsobjects';
  return (rt, f) => {
    const over = iterable(rt, f);
    if (over === null && nullIsEmpty) return NORMAL;
    rt.at(s.loc);
    if (over === null) throw nullPointer();
    const it = iterator(rt, over, []);
    if (it === null) throw nullPointer();
    while (truthy(rt, hasNext(rt, it, []))) {
      f.locals[slot] = conv(rt.program, next(rt, it, []));
      checkStop();
      const done = body(rt, f);
      if (done === BREAK) break;
      if (done === RETURN) return RETURN;
      rt.at(s.loc);
    }
    f.locals[slot] = null;
    return NORMAL;
  };
}

export function tryStmt(b: Build, s: A.TryStmt): Exec {
  const body = block(b, s.body);
  const clauses = s.catches.map((c) => {
    const inner = innerBlock(b);
    const { slot } = inner.names.declare(c.name, c.type);
    return { slot, run: block(inner, c.body) };
  });
  const last = s.finally && block(b, s.finally);
  return (rt, f) => {
    let done: Completion = NORMAL;
    let pending: { error: unknown } | undefined;
    try {
      done = body(rt, f);
    } catch (raised) {
      const err = rt.located(raised, rt.here);
      rt.at(s.loc);
      const caught = err instanceof ApexException ? catchClause(rt, s, err, f.owner) : undefined;
      if (!caught) pending = { error: err };
      else {
        const clause = clauses[caught.at]!;
        f.locals[clause.slot] = ref(caught.obj);
        try {
          done = clause.run(rt, f);
        } catch (inner) {
          pending = { error: rt.located(inner, rt.here) };
        }
      }
    }
    if (pending && !(pending.error instanceof ApexException && !isUncatchable(pending.error))) throw pending.error;
    if (last) {
      const { ret } = f;
      const ended = last(rt, f);
      if (ended !== NORMAL) return ended;
      f.ret = ret;
    }
    if (pending) throw pending.error;
    return done;
  };
}

export function switchStmt(b: Build, s: A.SwitchStmt): Exec {
  const value = after(compileExpr(b, s.value), probeOf(b, s));
  const whens = s.whens.map((w) => {
    const inner = innerBlock(b);
    const slot = w.typed ? inner.names.declare(w.typed.name, w.typed.type).slot : -1;
    const tests = w.values.map(whenTest);
    const { typed } = w;
    const hits = b.marks && w.values.map((x) => probeOf(b, x));
    const matches = typed
      ? before((rt: Run, f: Frame, v: Value) => v !== null && conforms(rt.program, v, typed.type, f.owner), probeOf(b, typed))
      : hits
        ? (rt: Run, _: Frame, v: Value) => tests.some((test, i) => (hits[i]?.(rt), test(v)))
        : (_: Run, __: Frame, v: Value) => tests.some((test) => test(v));
    return { matches, slot, run: block(inner, w.body) };
  });
  const otherwise = s.else && block(b, s.else);
  return (rt, f) => {
    const v = value(rt, f);
    rt.at(s.loc);
    for (const w of whens) {
      if (!w.matches(rt, f, v)) continue;
      if (w.slot >= 0) f.locals[w.slot] = v;
      return w.run(rt, f);
    }
    return otherwise ? otherwise(rt, f) : NORMAL;
  };
}

function whenTest(w: A.WhenValue): (v: Value) => boolean {
  if (w.kind === 'Enum') {
    const wanted = w.name.toLowerCase();
    return (v) => {
      if (v === null) return false;
      const constant = v.t === 'Ref' ? enumConstant(v.v) : undefined;
      if (!constant) throw new NotImplementedError(`when ${w.name} on a ${typeOf(v)}`, w.loc);
      return constant.name.toLowerCase() === wanted;
    };
  }
  const lit = literal(w.literal);
  return (v) => {
    if (lit === null || v === null) return lit === v;
    if (lit.t === 'String' && v.t === 'String') return lit.v === v.v;
    if (isNumber(lit) && isNumber(v)) return looseEquals(lit, v);
    throw new NotImplementedError(`when ${lit.t} on a ${typeOf(v)}`, w.literal.loc);
  };
}
