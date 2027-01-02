// Compiling what reads or writes the org: DML statements, System.runAs, inline SOQL and SOSL.

import type * as A from '@napex/apex-parser';
import type { Build, Frame } from '../program/scope.ts';
import { type Code, type Exec, type Run, NORMAL } from '../run/run.ts';
import { NotImplementedError, type Value } from '@napex/apex-model';
import { after, probeOf } from '../coverage/probes.ts';
import { bindsOf } from '../database/soql-binds.ts';
import { block } from './compile-statements.ts';
import { declaredTypeOf } from '../types/static-types.ts';
import { linked } from './compiled.ts';
import { compileExpr } from './compile.ts';
import { dml, runAs, runAsVersion } from '../database/dml-statements.ts';
import { nested } from '../calls/frames.ts';
import { runQuery } from '../database/soql.ts';
import { searchOf } from '../database/sosl.ts';

export function runAsStmt(b: Build, s: A.RunAsStmt): Exec {
  const user = after(compileExpr(b, s.args[0]!), probeOf(b, s));
  const body = block(b, s.body);
  const isVersion = linked(b, (program, owner, script) => declaredTypeOf(program, s.args[0]!, owner, b, script) === 'version');
  return (rt, f) => {
    const v = user(rt, f);
    rt.at(s.loc);
    return isVersion(rt, f) ? runAsVersion(rt, v, () => body(rt, f)) : runAs(rt, v, s.loc, () => body(rt, f));
  };
}

export function dmlStmt(b: Build, s: A.DmlStmt): Exec {
  const hit = probeOf(b, s);
  const records = after(compileExpr(b, s.value), s.others ? undefined : hit);
  const others = s.others && after(compileExpr(b, s.others), hit);
  return (rt, f) => {
    const v = records(rt, f);
    const more = others ? others(rt, f) : null;
    rt.at(s.loc);
    dml(rt, s, v, more);
    return NORMAL;
  };
}

export function soqlCode(b: Build, e: A.SoqlExpr): Code {
  const binds = new Map<A.Expr, Code>();
  const types = new Map<A.Expr, (rt: Run, f: Frame) => string | undefined>();
  for (const expr of bindsOf(e.query)) {
    binds.set(expr, compileExpr(b, expr));
    types.set(expr, linked(b, (program, owner, script) => declaredTypeOf(program, expr, owner, b, script)));
  }
  const built = probeOf(b, e);
  return (rt, f) => {
    rt.at(e.loc);
    const value = (expr: A.Expr): Value => {
      const v = binds.get(expr)!(rt, f);
      rt.at(e.loc);
      return v;
    };
    return runQuery(rt, e, { owner: f.owner, dynamic: false, value, declaredType: (expr) => types.get(expr)!(rt, f), built });
  };
}

export function soslCode(b: Build, e: A.SoslExpr): Code {
  const find = e.find && compileExpr(b, e.find);
  const names = e.boundNames.map((bind) => bind.name);
  for (const c of e.clauses) if (c.kind === 'limitBind') names.push(c.name);
  const bound = new Map(names.map((name) => [name.toLowerCase(), compileExpr(b, { kind: 'Name', name, loc: e.loc })]));
  return (rt, f) => {
    find?.(rt, f);
    rt.at(e.loc);
    const engine = rt.program.natives.searchEngine;
    if (!engine) throw new NotImplementedError('inline SOSL without a search engine', e.loc);
    const binds = new Map<string, Value>();
    for (const [name, value] of bound) binds.set(name, value(rt, f));
    rt.at(e.loc);
    return nested(rt, () => engine(rt.context(e.loc), { ...searchOf(e), binds }));
  };
}
