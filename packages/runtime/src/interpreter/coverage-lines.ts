// Interpreter: coverage lines — which source lines count, read from the syntax tree by the recorded rules, and which node's run covers each (docs/explanation/design/coverage.md).

import { parseClass, parseTrigger } from '@napex/parser';
import type * as A from '@napex/parser';
import { bindsOf } from './soql-binds.ts';

/** A line of a file that a coverage run may hit. */
export interface Spot {
  readonly file: string;
  readonly line: number;
}

/**
 * The nodes a coverage run probes, each with its one line: an expression, a statement, a local's declarator, a `when`
 * value, a member's declaration, the block of a loop or a catch clause. A node not listed is not probed.
 */
export type Marks = ReadonlyMap<object, Spot>;

/** What compiles as one: a method, a constructor, a property's accessor, a class's field initializers and blocks, a script's statements. */
export type Compilable = A.MethodDecl | A.ConstructorDecl | A.Accessor | A.ClassDecl | A.AnonymousUnit;

const isStringLiteral = (e: A.Expr): boolean => e.kind === 'Literal' && e.type === 'String';
const isInteger = (t: A.TypeRef): boolean => t.name.toLowerCase() === 'integer' && !t.args.length;

/** `System.debug(...)`. */
const isDebug = (e: A.Expr): boolean => e.kind === 'Call' && e.name.toLowerCase() === 'debug' && e.target?.kind === 'Name' && e.target.name.toLowerCase() === 'system';

/**
 * The node a for-each loop variable's name is marked by. The name has no node of its own, and the loop's node already
 * stands for the keyword's line, so its TypeRef, written beside the name, stands for the name.
 */
export const loopVariable = (s: A.ForEachStmt): object => s.type;

/** The operands of a `+` chain, left to right. */
const addends = (e: A.Expr): A.Expr[] => (e.kind === 'Binary' && e.op === '+' ? [...addends(e.left), ...addends(e.right)] : [e]);

/** A `static final String` set to one literal, which the compiler keeps as a constant: none of its lines count. */
function isStringConstant(decl: A.ClassDecl, init: Extract<A.Initializer, { kind: 'FieldInit' }>): boolean {
  if (!init.static || !isStringLiteral(init.value)) return false;
  const field = decl.fields.find((f) => f.name === init.name);
  return !!field && field.modifiers.includes('final') && /^(system\.)?string$/i.test(field.type.name);
}

/**
 * One walk of a syntax tree. A line counts where `mark` or `count` names it; the run covers it through the nodes
 * `mark` names, so a line only ever `count`ed is never covered.
 */
class Walk {
  readonly lines = new Set<number>();
  readonly marks = new Map<object, Spot>();
  /** For each local in scope, lowercase, whether it is an Integer. */
  private locals = new Map<string, boolean>();

  private count(loc: A.Loc, line = loc.line): void {
    this.lines.add(line);
  }

  private mark(node: object, loc: A.Loc, line = loc.line): void {
    this.count(loc, line);
    this.marks.set(node, { file: loc.file, line });
  }

  private scoped(walk: () => void): void {
    const outer = this.locals;
    this.locals = new Map(outer);
    walk();
    this.locals = outer;
  }

  private local(name: string, type: A.TypeRef): void {
    this.locals.set(name.toLowerCase(), isInteger(type));
  }

  method(m: A.MethodDecl): void {
    if (!m.body) return;
    this.mark(m, m.loc, m.nameLine);
    this.withParams(m.params, m.body);
  }

  ctor(c: A.ConstructorDecl): void {
    this.mark(c, c.loc);
    this.withParams(c.params, c.body);
  }

  private withParams(params: readonly A.Param[], body: A.Block): void {
    this.scoped(() => {
      for (const p of params) this.local(p.name, p.type);
      this.statement(body);
    });
  }

  accessor(a: A.Accessor): void {
    if (a.body) this.statement(a.body);
  }

  initializers(decl: A.ClassDecl): void {
    for (const init of decl.initializers) {
      if (init.kind === 'InitBlock') this.statement(init.body);
      else if (!isStringConstant(decl, init)) {
        this.mark(init, init.loc);
        this.expr(init.value);
      }
    }
  }

  script(unit: A.AnonymousUnit): void {
    for (const s of unit.body.stmts) this.statement(s);
  }

  /** A class and everything declared in it. */
  classDecl(decl: A.ClassDecl): void {
    for (const m of decl.methods) this.method(m);
    for (const c of decl.constructors) this.ctor(c);
    for (const p of decl.properties) {
      // No mark: the run hits a property when it reads or writes it (propertySpot).
      this.count(p.loc, propertySpot(p).line);
      for (const a of [p.getter, p.setter]) if (a) this.accessor(a);
    }
    this.initializers(decl);
    for (const inner of decl.classes) this.classDecl(inner);
  }

  unit(u: A.AnonymousUnit): void {
    this.script(u);
    for (const m of u.methods) this.method(m);
    for (const c of u.classes) this.classDecl(c);
  }

  /** The block of a loop or a catch clause counts on the line of its `{`; a loop written without a body has none. */
  private entered(body: A.Stmt, of?: A.Loc): void {
    if (body.kind === 'Block' && !(of && body.loc.line === of.line && body.loc.col === of.col)) this.mark(body, body.loc);
    this.statement(body);
  }

  private statement(s: A.Stmt, elseIf = false): void {
    switch (s.kind) {
      case 'Block':
        return this.scoped(() => s.stmts.forEach((x) => this.statement(x)));
      case 'LocalVar':
        for (const d of s.decls) {
          if (d.init) this.expr(d.init);
          this.mark(d, d.loc);
          this.local(d.name, s.type);
        }
        return;
      case 'ExprStmt':
        if (!isDebug(s.expr)) this.expr(s.expr);
        return;
      case 'If':
        // `else if` has no line of its own.
        if (!elseIf) this.mark(s, s.loc);
        this.expr(s.cond);
        this.statement(s.then);
        if (s.else) this.statement(s.else, s.else.kind === 'If');
        return;
      case 'While':
        this.mark(s, s.loc);
        this.expr(s.cond);
        return this.entered(s.body, s.loc);
      case 'DoWhile':
        this.statement(s.body);
        return this.expr(s.cond);
      case 'For':
        return this.scoped(() => {
          if (Array.isArray(s.init)) s.init.forEach((e) => this.expr(e));
          else if (s.init) this.statement(s.init);
          if (s.cond) this.expr(s.cond);
          s.update.forEach((e) => this.expr(e));
          this.entered(s.body, s.loc);
        });
      case 'ForEach':
        return this.scoped(() => {
          this.mark(s, s.loc);
          this.expr(s.iterable);
          this.mark(loopVariable(s), s.loc, s.nameLine);
          this.local(s.name, s.type);
          this.entered(s.body, s.loc);
        });
      case 'Return':
        this.mark(s, s.loc);
        if (s.value) this.expr(s.value);
        return;
      case 'Break':
      case 'Continue':
      case 'Unsupported':
        return this.mark(s, s.loc);
      case 'Try':
        this.mark(s, s.loc);
        this.statement(s.body);
        for (const c of s.catches) {
          this.scoped(() => {
            this.local(c.name, c.type);
            this.entered(c.body);
          });
        }
        if (s.finally) this.statement(s.finally);
        return;
      case 'Throw':
        this.mark(s, s.loc);
        return this.expr(s.value);
      case 'Dml':
        this.mark(s, s.loc);
        this.expr(s.value);
        if (s.others) this.expr(s.others);
        return;
      case 'RunAs':
        this.mark(s, s.loc);
        s.args.forEach((e) => this.expr(e));
        return this.statement(s.body);
      case 'Switch':
        this.mark(s, s.loc);
        this.expr(s.value);
        for (const w of s.whens) {
          for (const v of w.values) this.mark(v, v.kind === 'Enum' ? v.loc : v.literal.loc);
          if (w.typed) this.mark(w.typed, w.typed.type.loc);
          this.scoped(() => {
            if (w.typed) this.local(w.typed.name, w.typed.type);
            this.statement(w.body);
          });
        }
        if (s.else) this.statement(s.else);
        return;
      default:
        // A new statement says here which of its lines count.
        return s satisfies never;
    }
  }

  private expr(e: A.Expr): void {
    switch (e.kind) {
      case 'Literal':
      case 'Name':
      case 'This':
      case 'Super':
      case 'TypeLiteral':
      case 'Unsupported':
        return this.mark(e, e.loc);
      case 'Dot':
        this.expr(e.target);
        return this.mark(e, e.loc, e.nameLine);
      case 'Call':
        if (e.target) this.expr(e.target);
        e.args.forEach((a) => this.expr(a));
        return this.mark(e, e.loc, e.nameLine);
      case 'CtorCall':
        e.args.forEach((a) => this.expr(a));
        return this.mark(e, e.loc);
      case 'New':
        return this.creation(e);
      case 'Soql':
        this.mark(e, e.loc);
        for (const bind of bindsOf(e.query)) this.expr(bind);
        return;
      case 'Sosl':
        this.mark(e, e.loc);
        if (e.find) this.expr(e.find);
        return;
      case 'Binary':
        return this.binary(e);
      case 'Unary':
        this.expr(e.operand);
        // Of the operators only `!` has code of its own.
        if (e.op === '!') this.mark(e, e.loc);
        return;
      case 'Update':
        return this.expr(e.target);
      case 'Assign':
        return this.assign(e);
      case 'Conditional':
        this.expr(e.cond);
        this.expr(e.then);
        return this.expr(e.else);
      case 'Cast':
      case 'InstanceOf':
        return this.expr(e.value);
      case 'Index':
        this.expr(e.target);
        return this.expr(e.index);
      default:
        // A new expression says here which of its lines count.
        return e satisfies never;
    }
  }

  private creation(e: A.NewExpr): void {
    this.mark(e, e.loc);
    // `new Account(Name = 'x')`: the names are fields, so only the values are code.
    for (const a of e.args) this.expr(a.kind === 'Assign' && a.target.kind === 'Name' ? a.value : a);
    const { init } = e;
    if (init?.kind === 'Elements') init.values.forEach((v) => this.expr(v));
    else if (init?.kind === 'Size') this.expr(init.size);
    else if (init?.kind === 'Pairs') {
      for (const p of init.pairs) {
        this.expr(p.key);
        this.expr(p.value);
      }
    }
  }

  private binary(e: A.BinaryExpr): void {
    if (e.op === '+') {
      let afterString = false;
      for (const operand of addends(e)) {
        const string = isStringLiteral(operand);
        // The compiler joins a string literal to the one before it.
        if (!string || !afterString) this.expr(operand);
        afterString = string;
      }
      return;
    }
    this.expr(e.left);
    const nullTest = (e.op === '==' || e.op === '!=') && e.right.kind === 'Literal' && e.right.type === 'Null';
    if (!nullTest) this.expr(e.right);
  }

  private assign(e: A.AssignExpr): void {
    this.expr(e.target);
    const one = this.increment(e);
    if (!one) return this.expr(e.value);
    // `v += 1` of an Integer local becomes one increment: the `1` is part of it and runs nothing of its own.
    if (e.value.kind === 'Binary') this.expr(e.value.left);
    this.count(one.loc);
  }

  /** The `1` of `v += 1` or `v = v + 1`, `v` an Integer local or parameter. */
  private increment({ op, target, value }: A.AssignExpr): A.Expr | undefined {
    if (target.kind !== 'Name' || !this.locals.get(target.name.toLowerCase())) return undefined;
    const isOne = (e: A.Expr) => e.kind === 'Literal' && e.type === 'Integer' && Number(e.value) === 1;
    if (op === '+=') return isOne(value) ? value : undefined;
    if (op !== '=' || value.kind !== 'Binary' || value.op !== '+' || !isOne(value.right)) return undefined;
    const { left } = value;
    return left.kind === 'Name' && left.name.toLowerCase() === target.name.toLowerCase() ? value.right : undefined;
  }
}

/** What a coverage run probes in one compiled body. */
export function marksOf(d: Compilable): Marks {
  const walk = new Walk();
  if ('typeKind' in d) walk.initializers(d);
  else if (!('kind' in d)) walk.accessor(d);
  else if (d.kind === 'Method') walk.method(d);
  else if (d.kind === 'Constructor') walk.ctor(d);
  else walk.script(d);
  return walk.marks;
}

const properties = new WeakMap<A.PropertyDecl, Spot>();

/** A property's name: covered when the property is read or written. */
export function propertySpot(p: A.PropertyDecl): Spot {
  let spot = properties.get(p);
  if (!spot) properties.set(p, (spot = { file: p.loc.file, line: p.nameLine }));
  return spot;
}

/**
 * The lines of a .cls or .trigger file that count towards coverage, ascending: none for a test class. `file` is the
 * name the source is loaded under. Throws ApexSyntaxError on parse errors.
 */
export function linesThatCount(kind: 'class' | 'trigger', source: string, file: string): number[] {
  const walk = new Walk();
  if (kind === 'trigger') walk.unit(parseTrigger(source, file).unit);
  else {
    const decl = parseClass(source, file);
    if (!decl.annotations.some((a) => a.name.toLowerCase() === 'istest')) walk.classDecl(decl);
  }
  return [...walk.lines].sort((a, b) => a - b);
}
