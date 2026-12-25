// Every line that counts gets a probe (docs/explanation/design/coverage.md): bodies of the conformance classes are compiled, not run, in the coverage form. A line counted and never probed would read as uncovered for ever, and no recording without that syntax would notice.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { ApexSyntaxError, parseClass, parseTrigger, type AnonymousUnit, type ClassDecl } from '@napex/apex-parser';
import { accessorBody, constructorBody, initializersOf, methodBody, scriptBody } from '../compile/bodies.ts';
import { linesThatCount, unnamedLines, propertySpot } from './coverage-lines.ts';

const compiler = vi.hoisted(() => ({ made: [] as ReadonlyMap<object, { line: number }>[], asked: new Set<object>() }));

vi.mock('./coverage-lines.ts', async (original) => {
  const real = await original<typeof import('./coverage-lines.ts')>();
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

const mode = { census: false, coverage: true };

function compileClass(decl: ClassDecl): number[] {
  for (const m of decl.methods) if (m.body) methodBody(mode, m, true);
  for (const c of decl.constructors) constructorBody(mode, c);
  for (const p of decl.properties) for (const a of [p.getter, p.setter]) if (a?.body) accessorBody(mode, p, a);
  initializersOf(mode, decl, true);
  return [...decl.properties.map((p) => propertySpot(p).line), ...decl.classes.flatMap(compileClass)];
}

function compileTrigger(unit: AnonymousUnit): number[] {
  scriptBody(mode, unit);
  for (const m of unit.methods) if (m.body) methodBody(mode, m, false);
  return unit.classes.flatMap(compileClass);
}

const INCREMENT_ONE = /^\s*1\s*\)*\s*;?\s*(\/\/.*)?$/;

const CONFORMANCE = fileURLToPath(new URL('../../../../conformance', import.meta.url));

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
      const source = readFileSync(path, 'utf8').replace(/@isTest(\s*\([^)]*\))?/gi, (a) => ' '.repeat(a.length));
      compiler.made.length = 0;
      compiler.asked.clear();
      let properties: number[];
      try {
        properties = kind === 'trigger' ? compileTrigger(parseTrigger(source, file).unit) : compileClass(parseClass(source, file));
      } catch (err) {
        if (err instanceof ApexSyntaxError) continue;
        throw new Error(`${file}: ${(err as Error).message}`);
      }
      compiled++;
      const marks = compiler.made.flatMap((m) => [...m]);
      const probed = new Set([...properties, ...marks.filter(([node]) => compiler.asked.has(node)).map(([, spot]) => spot.line)]);
      const unasked = marks.filter(([node]) => !compiler.asked.has(node)).map(([, spot]) => spot.line);
      const counted = linesThatCount(kind, source, file);
      const lines = source.split('\n');
      const neverRun = new Set(unnamedLines(kind, source, file).map(([line]) => line));
      const missed = counted.filter((l) => !probed.has(l) && !neverRun.has(l) && !INCREMENT_ONE.test(lines[l - 1]!));
      const extra = [...probed].filter((l) => !counted.includes(l));
      if (missed.length || extra.length || unasked.length) wrong.push(`${file}: never probed ${[...missed, ...unasked].join(',') || '-'}, probed but not counted ${extra.join(',') || '-'}`);
    }
    expect(wrong).toEqual([]);
    expect(compiled).toBeGreaterThan(350);
  });
});
