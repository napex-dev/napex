// Interpreter: the vocabulary of compiled Apex — closures, how a statement ends, a body's local variables as slots, and links checked against the world (docs/explanation/design/language.md).

import { type Frame, type Build, type CodeFrame, Names } from '../program/scope.ts';
import type { Run, Code, Exec } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { nullPointer, type Value } from '@napex/apex-model';
import type { World } from '../program/world.ts';
import { Program } from '../program/program.ts';
import type { UserClass } from '@napex/apex-type-checker';

export const CUT = { t: 'Boolean', v: false, link: 'cut' } as unknown as Exclude<Value, null>;
export const NO_PARENT = { t: 'Boolean', v: false, link: 'no parent' } as unknown as Exclude<Value, null>;

export function inOrder(b: Build, stmts: readonly A.Stmt[], compile: (b: Build, s: A.Stmt) => Exec): Exec[] {
  return stmts.map((s) => {
    const at = { ...b };
    const run = compile(at, s);
    b.names = at.names;
    return run;
  });
}

export const innerBlock = (b: Build): Build => ({ ...b, names: new Names(b.names) });

export function linked<T>(b: Build, link: (program: Program, owner: UserClass | undefined, script: CodeFrame | undefined) => T): (rt: Run, f: Frame) => T {
  if (b.scriptMethod) return (rt, f) => link(rt.program, f.owner, rt.scriptFrame);
  let world: World | undefined;
  let held: T;
  return (rt, f) => {
    if (rt.program.world === world) return held;
    const made = link(rt.program, f.owner, undefined);
    world = rt.program.world;
    return (held = made);
  };
}

export function argumentCodes(codes: readonly Code[]): (rt: Run, f: Frame) => Value[] {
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

export function nullAt(rt: Run, loc: A.Loc): never {
  rt.at(loc);
  throw nullPointer();
}
