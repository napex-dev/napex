// Interpreter: bodies — compiling a method, constructor, accessor, initializer or script once, on first use, and running it as a frame of the Apex call stack.

import type * as A from '@napex/parser';
import { ApexException, type ApexObject, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { MAX_STACK_DEPTH, compileExpr, compileStmt, type Frame, type Interpreter } from '../interpreter.ts';
import { NORMAL, Names, argumentCodes, inOrder, type Build, type Code, type Run } from './compiled.ts';
import { converter, type Converter } from './convert.ts';
import { marksOf, type Compilable } from './coverage-lines.ts';
import { after, before, probeOf, type Probe } from './probes.ts';
import { block } from './compile-statements.ts';
import { checkStop } from './stop.ts';

export interface Body {
  readonly run: Run;
  readonly names: Names;
  /** One per parameter: the value as the parameter's slot holds it. */
  readonly takes: readonly Converter[];
}

/** How the run at hand has its code compiled. */
type Mode = Pick<Build, 'census' | 'marks'>;

/**
 * Compiled forms by the declaration they come from, for the life of the process. A census run's go on past Gaps and
 * a coverage run's have probes, so each is kept apart from the plain ones.
 */
class Compiled<D extends Compilable, C> {
  private readonly plain = new WeakMap<D, C>();
  private readonly census = new WeakMap<D, C>();
  private readonly coverage = new WeakMap<D, C>();

  of(rt: Interpreter, d: D, compile: (mode: Mode) => C): C {
    const kept = rt.census ? this.census : rt.hits ? this.coverage : this.plain;
    let code = kept.get(d);
    if (!code) kept.set(d, (code = compile({ census: rt.census !== undefined, ...(rt.hits && { marks: marksOf(d) }) })));
    return code;
  }
}

function bodyOf(params: readonly { name: string; type: A.TypeRef }[], b: Omit<Build, 'names'>, compile: (b: Build) => Run): Body {
  const names = new Names();
  for (const p of params) names.declare(p.name, p.type);
  return { run: compile({ ...b, names }), names, takes: params.map((p) => converter(p.type.name)) };
}

export interface Method extends Body {
  readonly future: boolean;
  /** The result as the return type holds it; undefined for a void method. */
  readonly gives: Converter | undefined;
}

const methods = new Compiled<A.MethodDecl, Method>();

/** The compiled form of a method that has a body. `owned`: a class's method, not a script's. */
export function methodBody(rt: Interpreter, m: A.MethodDecl, owned: boolean): Method {
  return methods.of(rt, m, (mode) => ({
    ...bodyOf(m.params, { owned, instance: owned && !m.modifiers.includes('static'), ...mode, ...(owned ? {} : { scriptMethod: true as const }) }, (b) => before(block(b, m.body!), probeOf(b, m))),
    future: m.annotations.some((a) => a.name.toLowerCase() === 'future'),
    gives: m.returnType ? converter(m.returnType.name) : undefined,
  }));
}

export interface Constructor extends Body {
  /** `this(…)` or `super(…)` as the first statement, with its arguments' code. */
  readonly chained?: { call: A.CtorCallExpr; b: Build; args: (rt: Interpreter, f: Frame) => Value[] };
  /** Coverage: the constructor was entered. */
  readonly enter?: Probe;
}

const constructors = new Compiled<A.ConstructorDecl, Constructor>();

export function constructorBody(rt: Interpreter, c: A.ConstructorDecl): Constructor {
  return constructors.of(rt, c, (mode) => {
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

/** A property's getter or setter, which has a body. A setter's one parameter is `value`. */
export function accessorBody(rt: Interpreter, prop: A.PropertyDecl, accessor: A.Accessor): Body {
  return accessors.of(rt, accessor, (mode) =>
    bodyOf(accessor === prop.setter ? [{ name: 'value', type: prop.type }] : [], { owned: true, instance: !prop.modifiers.includes('static'), accessor: prop.name.toLowerCase(), ...mode }, (b) => block(b, accessor.body!)),
  );
}

/** A field initializer's value, or an initializer block. */
export type InitCode = { init: Extract<A.Initializer, { kind: 'FieldInit' }>; value: Code } | { init: Extract<A.Initializer, { kind: 'InitBlock' }>; run: Run };

export interface Initializers {
  readonly names: Names;
  readonly list: readonly InitCode[];
}

const initializers = new Compiled<A.ClassDecl, { static: Initializers; instance: Initializers }>();

export function initializersOf(rt: Interpreter, decl: A.ClassDecl, isStatic: boolean): Initializers {
  const both = initializers.of(rt, decl, (mode) => {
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
  readonly stmts: readonly Run[];
}

const scripts = new Compiled<A.AnonymousUnit, Script>();

/** An anonymous script's or trigger's top-level statements, whose variables are the script's own, seen by its methods (case dml/092). */
export function scriptBody(rt: Interpreter, unit: A.AnonymousUnit): Script {
  return scripts.of(rt, unit, (mode) => {
    const b: Build = { names: new Names(), owned: false, instance: false, ...mode };
    return { stmts: inOrder(b, unit.body.stmts, compileStmt), b };
  });
}

/** Runs a script's statements in the frame of the call stack pushed for it. A top-level `return;` ends it normally. */
export function runScript(rt: Interpreter, unit: A.AnonymousUnit): void {
  const { b, stmts } = scriptBody(rt, unit);
  const f: Frame = { owner: undefined, self: undefined, locals: new Array<Value>(b.names.body.count), ret: null };
  rt.script = { b, f };
  for (const run of stmts) if (run(rt, f) !== NORMAL) return;
}

/** Local variables for a body, its parameters set from the arguments. */
export function localsFor(rt: Interpreter, body: Body, args: readonly Value[]): Value[] {
  const locals = new Array<Value>(body.names.body.count);
  const { takes } = body;
  for (let i = 0; i < takes.length; i++) locals[i] = takes[i]!(rt, args[i]!);
  return locals;
}

/** Runs code one level deeper on the Apex call stack, as the frame `name`; returns what it returned. An error leaves with its location and stack set. */
export function runFrame(rt: Interpreter, run: Run, locals: Value[], owner: UserClass | undefined, self: ApexObject | undefined, name: string): Value {
  if (rt.depth >= MAX_STACK_DEPTH) throw tooDeep();
  checkStop();
  const f: Frame = { owner, self, locals, ret: null };
  const { here } = rt;
  rt.depth++;
  rt.frames.push({ name, callSite: here, owner });
  try {
    run(rt, f);
    return f.ret;
  } catch (err) {
    throw rt.located(err, rt.here);
  } finally {
    rt.depth--;
    rt.frames.pop();
    rt.here = here;
  }
}

export const tooDeep = () => new ApexException('System.LimitException', `Maximum stack depth reached: ${MAX_STACK_DEPTH + 1}`);
