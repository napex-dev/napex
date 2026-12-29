// Interpreter: bodies — compiling a method, constructor, accessor, initializer or script once, on first use, and running it as a frame of the Apex call stack.

import { type Frame, Names, type Build } from '../program/scope.ts';
import { type Run, NORMAL, type Exec, type Probe, type Constructor, type InitCode, type Initializers, type Method, type Body } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import type { Value } from '@napex/apex-model';
import { compileExpr, compileStmt } from './compile.ts';
import { argumentCodes, inOrder } from './compiled.ts';
import { converter } from '../types/convert.ts';
import { marksOf, type Compilable } from '../coverage/coverage-lines.ts';
import { after, before, probeOf } from '../coverage/probes.ts';
import { block } from './compile-statements.ts';

export interface Mode {
  readonly census: boolean;
  readonly coverage: boolean;
}

export const modeOf = (rt: Run): Mode => ({ census: rt.census !== undefined, coverage: rt.hits !== undefined });

export const modeIn = (b: Build): Mode => ({ census: b.census, coverage: b.marks !== undefined });

type Flags = Pick<Build, 'census' | 'marks'>;

class Compiled<D extends Compilable, C> {
  private readonly plain = new WeakMap<D, C>();
  private readonly census = new WeakMap<D, C>();
  private readonly coverage = new WeakMap<D, C>();

  of(mode: Mode, d: D, compile: (flags: Flags) => C): C {
    const kept = mode.census ? this.census : mode.coverage ? this.coverage : this.plain;
    let code = kept.get(d);
    if (!code) kept.set(d, (code = compile({ census: mode.census, ...(mode.coverage && { marks: marksOf(d) }) })));
    return code;
  }
}

function bodyOf(params: readonly { name: string; type: A.TypeRef }[], b: Omit<Build, 'names'>, compile: (b: Build) => Exec): Body {
  const names = new Names();
  for (const p of params) names.declare(p.name, p.type);
  return { run: compile({ ...b, names }), names, takes: params.map((p) => converter(p.type.name)) };
}

const methods = new Compiled<A.MethodDecl, Method>();

export function methodBody(mode: Mode, m: A.MethodDecl, owned: boolean): Method {
  return methods.of(mode, m, (mode) => ({
    ...bodyOf(m.params, { owned, instance: owned && !m.modifiers.includes('static'), method: m, ...mode, ...(owned ? {} : { scriptMethod: true as const }) }, (b) => before(block(b, m.body!), probeOf(b, m))),
    future: m.annotations.some((a) => a.name.toLowerCase() === 'future'),
    gives: m.returnType ? converter(m.returnType.name) : undefined,
  }));
}

const constructors = new Compiled<A.ConstructorDecl, Constructor>();

export function constructorBody(mode: Mode, c: A.ConstructorDecl): Constructor {
  return constructors.of(mode, c, (mode) => {
    const [first, ...rest] = c.body.stmts;
    const call = first?.kind === 'ExprStmt' && first.expr.kind === 'CtorCall' ? first.expr : undefined;
    let chained: Constructor['chained'];
    let enter: Probe | undefined;
    const body = bodyOf(c.params, { owned: true, instance: true, ...mode }, (b) => {
      enter = probeOf(b, c);
      if (call) chained = { call, b, args: after(argumentCodes(call.args.map((a) => compileExpr(b, a))), probeOf(b, call)) };
      return block(b, call ? { ...c.body, stmts: rest } : c.body);
    });
    return { ...body, ...(chained && { chained }), ...(enter && { enter }) };
  });
}

const accessors = new Compiled<A.Accessor, Body>();

export function accessorBody(mode: Mode, prop: A.PropertyDecl, accessor: A.Accessor): Body {
  return accessors.of(mode, accessor, (mode) =>
    bodyOf(accessor === prop.setter ? [{ name: 'value', type: prop.type }] : [], { owned: true, instance: !prop.modifiers.includes('static'), accessor: prop.name.toLowerCase(), ...mode }, (b) => block(b, accessor.body!)),
  );
}

const initializers = new Compiled<A.ClassDecl, { static: Initializers; instance: Initializers }>();

export function initializersOf(mode: Mode, decl: A.ClassDecl, isStatic: boolean): Initializers {
  const both = initializers.of(mode, decl, (mode) => {
    const compile = (wanted: boolean): Initializers => {
      const b: Build = { names: new Names(), owned: true, instance: !wanted, ...mode };
      const list = decl.initializers.filter((i) => i.static === wanted).map((init): InitCode => (init.kind === 'InitBlock' ? { init, run: block(b, init.body) } : { init, value: after(compileExpr(b, init.value), probeOf(b, init)) }));
      return { names: b.names, list };
    };
    return { static: compile(true), instance: compile(false) };
  });
  return isStatic ? both.static : both.instance;
}

export interface Script {
  readonly b: Build;
  readonly stmts: readonly Exec[];
}

const scripts = new Compiled<A.AnonymousUnit, Script>();

export function scriptBody(mode: Mode, unit: A.AnonymousUnit): Script {
  return scripts.of(mode, unit, (mode) => {
    const b: Build = { names: new Names(), owned: false, instance: false, ...mode };
    return { stmts: inOrder(b, unit.body.stmts, compileStmt), b };
  });
}

export function runScript(rt: Run, unit: A.AnonymousUnit): void {
  const { b, stmts } = scriptBody(modeOf(rt), unit);
  const f: Frame = { owner: undefined, self: undefined, locals: new Array<Value>(b.names.body.count), ret: null };
  rt.declareScript({ b, f });
  rt.enter(f);
  try {
    for (const run of stmts) if (run(rt, f) !== NORMAL) return;
  } finally {
    rt.leave();
  }
}
