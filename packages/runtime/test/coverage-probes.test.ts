// Every line that counts gets a probe (docs/explanation/design/coverage.md): bodies of the conformance classes are compiled, not run, in the coverage form. A line counted and never probed would read as uncovered for ever, and no recording without that syntax would notice.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { ApexSyntaxError, parseClass, parseTrigger, type AnonymousUnit, type ClassDecl } from '@napex/parser';
import type { Interpreter } from '../src/interpreter.ts';
import { accessorBody, constructorBody, initializersOf, methodBody, scriptBody } from '../src/interpreter/bodies.ts';
import { linesThatCount, propertySpot } from '../src/interpreter/coverage-lines.ts';

/** The marks of each compiled body, and the nodes the compiler asked a probe for. */
const compiler = vi.hoisted(() => ({ made: [] as ReadonlyMap<object, { line: number }>[], asked: new Set<object>() }));

vi.mock('../src/interpreter/coverage-lines.ts', async (original) => {
  const real = await original<typeof import('../src/interpreter/coverage-lines.ts')>();
  class Recorded extends Map<object, { line: number }> {
    override get(node: object) {
      compiler.asked.add(node);
      return super.get(node);
    }
  }
  return {
    ...real,
    marksOf: (d: Parameters<typeof real.marksOf>[0]) => {
      const marks = new Recorded(real.marksOf(d));
      compiler.made.push(marks);
      return marks;
    },
  };
});

/** Enough of a run for the compiler to choose the coverage form. */
const rt = { hits: {} } as unknown as Interpreter;

/** Compiles every body of a class; returns the property lines, which a run's reads and writes hit rather than compiled code. */
function compileClass(decl: ClassDecl): number[] {
  for (const m of decl.methods) if (m.body) methodBody(rt, m, true);
  for (const c of decl.constructors) constructorBody(rt, c);
  for (const p of decl.properties) for (const a of [p.getter, p.setter]) if (a?.body) accessorBody(rt, p, a);
  initializersOf(rt, decl, true);
  return [...decl.properties.map((p) => propertySpot(p).line), ...decl.classes.flatMap(compileClass)];
}

function compileTrigger(unit: AnonymousUnit): number[] {
  scriptBody(rt, unit);
  for (const m of unit.methods) if (m.body) methodBody(rt, m, false);
  return unit.classes.flatMap(compileClass);
}

/** The `1` of an increment on a line of its own: it counts and the org never covers it (cases coverage/CovLines, CovWords). */
const INCREMENT_ONE = /^\s*1\s*\)*\s*;?\s*(\/\/.*)?$/;

const CONFORMANCE = fileURLToPath(new URL('../../conformance', import.meta.url));

describe('a coverage run probes every line that counts', () => {
  const files = ['cases', 'org'].flatMap((dir) =>
    readdirSync(join(CONFORMANCE, dir), { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(cls|trigger)$/.test(f))
      .map((f) => join(CONFORMANCE, dir, f)),
  );

  it('in the classes and triggers of conformance, test classes among them', () => {
    const wrong: string[] = [];
    let compiled = 0;
    for (const path of files) {
      const file = relative(CONFORMANCE, path);
      const kind = path.endsWith('.trigger') ? 'trigger' : 'class';
      // A test class counts no line: without its annotation it is one more class to compile.
      const source = readFileSync(path, 'utf8').replace(/@isTest(\s*\([^)]*\))?/gi, (a) => ' '.repeat(a.length));
      compiler.made.length = 0;
      compiler.asked.clear();
      let properties: number[];
      try {
        properties = kind === 'trigger' ? compileTrigger(parseTrigger(source, file).unit) : compileClass(parseClass(source, file));
      } catch (err) {
        if (err instanceof ApexSyntaxError) continue; // Cases that record a compile error.
        throw new Error(`${file}: ${(err as Error).message}`);
      }
      compiled++;
      const marks = compiler.made.flatMap((m) => [...m]);
      const probed = new Set([...properties, ...marks.filter(([node]) => compiler.asked.has(node)).map(([, spot]) => spot.line)]);
      // Also node by node: a line shared with a probed node would hide one that is not.
      const unasked = marks.filter(([node]) => !compiler.asked.has(node)).map(([, spot]) => spot.line);
      const counted = linesThatCount(kind, source, file);
      const lines = source.split('\n');
      const missed = counted.filter((l) => !probed.has(l) && !INCREMENT_ONE.test(lines[l - 1]!));
      const extra = [...probed].filter((l) => !counted.includes(l));
      if (missed.length || extra.length || unasked.length) wrong.push(`${file}: never probed ${[...missed, ...unasked].join(',') || '-'}, probed but not counted ${extra.join(',') || '-'}`);
    }
    expect(wrong).toEqual([]);
    expect(compiled).toBeGreaterThan(350);
  });
});
