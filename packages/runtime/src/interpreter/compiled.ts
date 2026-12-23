// Interpreter: the vocabulary of compiled Apex — closures, how a statement ends, a body's local variables as slots, and links checked against the world (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import { nullPointer, type Value } from '@napex/plugin-api';
import type { Frame, Interpreter } from '../interpreter.ts';
import type { Marks } from './coverage-lines.ts';
import type { World } from './world.ts';

/** A compiled expression. It captures only what the source fixes; the run arrives in `rt` and `f`. */
export type Code = (rt: Interpreter, f: Frame) => Value;

/** A compiled condition: an expression whose Boolean needs no boxing. */
export type Test = (rt: Interpreter, f: Frame) => boolean;

/** How a statement ended. A `return` leaves its value in `Frame.ret`. */
export type Completion = 0 | 1 | 2 | 3;
export const NORMAL = 0;
export const BREAK = 1;
export const CONTINUE = 2;
export const RETURN = 3;

/** A compiled statement. */
export type Run = (rt: Interpreter, f: Frame) => Completion;

/**
 * What a link of a dotted chain can give besides a value. CUT: a `?.` before it met null, so the rest of the chain is null
 * (case ops/041). NO_PARENT: a null parent record, whose fields read null (cases sobjects/019, 028).
 */
export const CUT = { t: 'Boolean', v: false, link: 'cut' } as unknown as Exclude<Value, null>;
export const NO_PARENT = { t: 'Boolean', v: false, link: 'no parent' } as unknown as Exclude<Value, null>;

/** A link's value to code that is not the next link. */
export const settled = (v: Value): Value => (v === CUT || v === NO_PARENT ? null : v);

export interface Local {
  slot: number;
  type: A.TypeRef;
}

/** The slots of one body: a method, constructor, accessor, initializer or script. */
class Slots {
  count = 0;
  /** The latest declaration of each name, in scope or not. */
  readonly last = new Map<string, Local>();
}

/** The local variables in scope at a place in the source. Names compare ignoring case. */
export class Names {
  private readonly vars = new Map<string, Local>();
  private readonly parent: Names | null;
  readonly body: Slots;

  constructor(parent: Names | null = null) {
    this.parent = parent;
    this.body = parent ? parent.body : new Slots();
  }

  /**
   * A later declaration of a name takes the slot of an earlier one that has ended, so the slot holds what the
   * latest block that ran left: dynamic SOQL binds it (case soql/249).
   */
  declare(name: string, type: A.TypeRef): Local {
    const key = name.toLowerCase();
    const ended = this.lookup(key) ? undefined : this.body.last.get(key);
    const local = { slot: ended ? ended.slot : this.body.count++, type };
    this.vars.set(key, local);
    this.body.last.set(key, local);
    return local;
  }

  lookup(name: string): Local | undefined {
    const key = name.toLowerCase();
    for (let n: Names | null = this; n; n = n.parent) {
      const found = n.vars.get(key);
      if (found) return found;
    }
    return undefined;
  }

  /** The value of a local as dynamic SOQL sees it: one in scope, else one of a block that has ended. Undefined for none, or one whose declaration has not run. */
  bound(name: string, locals: readonly (Value | undefined)[]): Value | undefined {
    const key = name.toLowerCase();
    for (let n: Names | null = this; n; n = n.parent) {
      const found = n.vars.get(key);
      const value = found && locals[found.slot];
      if (value !== undefined) return value;
    }
    const ended = this.body.last.get(key);
    return ended && locals[ended.slot];
  }
}

/** Where in the source code is compiled: what its names can mean. */
export interface Build {
  /** Names are looked up when the code first runs, so a declaration puts a new scope here and leaves the one code before it was compiled in. */
  names: Names;
  /** Code of a class; else of an anonymous script or a trigger. */
  readonly owned: boolean;
  /** Whether `this` exists. */
  readonly instance: boolean;
  /** Inside a property accessor, the property's own name, lowercase, reads its storage. */
  readonly accessor?: string;
  /** A method of a script, which sees the script's own variables as they are when it runs (case dml/092). */
  readonly scriptMethod?: true;
  /** A gap census run goes on past a Gap at every statement and expression (docs/explanation/design/tests.md). */
  readonly census: boolean;
  /** A coverage run only: the nodes of what is being compiled that are probed (docs/explanation/design/coverage.md). */
  readonly marks?: Marks;
}

/** Compiles statements in order, each seeing the variables declared before it; `b` ends up seeing them all. */
export function inOrder(b: Build, stmts: readonly A.Stmt[], compile: (b: Build, s: A.Stmt) => Run): Run[] {
  return stmts.map((s) => {
    const at = { ...b };
    const run = compile(at, s);
    b.names = at.names;
    return run;
  });
}

/** The same place, one block further in. */
export const innerBlock = (b: Build): Build => ({ ...b, names: new Names(b.names) });

/**
 * What `link` works out, kept while the run's world is the one it was worked out in. A script method's names can
 * change while the script runs, so it links each time.
 */
export function linked<T>(b: Build, link: (rt: Interpreter, f: Frame) => T): (rt: Interpreter, f: Frame) => T {
  if (b.scriptMethod) return link;
  let world: World | undefined;
  let held: T;
  return (rt, f) => {
    if (rt.world === world) return held;
    const made = link(rt, f);
    world = rt.world;
    return (held = made);
  };
}

/** A call's argument expressions as written, for an overload their declared types decide. */
export interface CallSite {
  readonly exprs: readonly A.Expr[];
  readonly b: Build;
}

/** Evaluates a call's arguments in order. */
export function argumentCodes(codes: readonly Code[]): (rt: Interpreter, f: Frame) => Value[] {
  const [a, b, c] = codes;
  switch (codes.length) {
    case 0:
      return () => [];
    case 1:
      return (rt, f) => [a!(rt, f)];
    case 2:
      return (rt, f) => [a!(rt, f), b!(rt, f)];
    case 3:
      return (rt, f) => [a!(rt, f), b!(rt, f), c!(rt, f)];
    default:
      return (rt, f) => {
        const out: Value[] = [];
        for (const code of codes) out.push(code(rt, f));
        return out;
      };
  }
}

/** Throws a null pointer at the source location. */
export function nullAt(rt: Interpreter, loc: A.Loc): never {
  rt.here = loc;
  throw nullPointer();
}
