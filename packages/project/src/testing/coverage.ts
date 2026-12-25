// Coverage of a test run (docs/explanation/design/coverage.md): the hits of every test class added up over the lines that count, limited to what was asked, and the verdict on a minimum.

import { relative } from 'node:path';
import { linesThatCount, unnamedLines } from '@napex/apex-interpreter';
import { slashed } from '@napex/schema';
import { fakeClasses, type OpenedProject, type SourceUnit } from '../open/index.ts';
import type { ClassResult } from './results.ts';

type UnitKind = 'class' | 'trigger';

export interface CoverageUnit {
  name: string;
  kind: UnitKind;
  file: string;
  lines: readonly number[];
  unnamed?: readonly (readonly [number, number])[];
}

export type Asked = { kind: 'all' } | { kind: 'covering'; units: readonly string[] } | { kind: 'tests' };

export interface CoverageInput {
  root: string;
  units: readonly CoverageUnit[];
  hits: readonly Readonly<Record<string, readonly number[]>>[];
  asked: Asked;
  stoppedAtGap: number;
  crashedOrNotCompiled: number;
}

export interface CoverageTotal {
  percent: number;
  covered: number;
  lines: number;
}

export interface UnitCoverage extends CoverageTotal {
  name: string;
  kind: UnitKind;
  file: string;
  uncovered: number[];
  unnamed?: (readonly [number, number])[];
}

interface CoverageReport {
  total?: CoverageTotal;
  stoppedAtGap: number;
  crashedOrNotCompiled: number;
  units: UnitCoverage[];
}

export interface Coverage {
  report: CoverageReport;
  asked: Asked['kind'];
  counts: ReadonlyMap<string, ReadonlyMap<number, number>>;
}

const percentOf = (covered: number, lines: number): number => (lines ? Math.floor((covered * 1000) / lines) / 10 : 100);

export function coverageReport({ root, units, hits, asked, stoppedAtGap, crashedOrNotCompiled }: CoverageInput): Coverage {
  const named = asked.kind === 'covering' ? new Set(asked.units.map((n) => n.toLowerCase())) : undefined;
  const counts = new Map<string, Map<number, number>>();
  const found: UnitCoverage[] = [];
  for (const u of units) {
    if (!u.lines.length || (named && !named.has(u.name.toLowerCase()))) continue;
    const count = new Map([...u.lines].sort((a, b) => a - b).map((line) => [line, 0]));
    for (const run of hits) {
      for (const line of new Set(run[u.file])) {
        const n = count.get(line);
        if (n !== undefined) count.set(line, n + 1);
      }
    }
    const uncovered = [...count].filter(([, n]) => !n).map(([line]) => line);
    const covered = count.size - uncovered.length;
    if (asked.kind === 'tests' && !covered) continue;
    const file = slashed(relative(root, u.file));
    counts.set(file, count);
    const unnamed = (u.unnamed ?? []).filter((pair) => pair.some((line) => count.get(line)));
    found.push({ name: u.name, kind: u.kind, file, percent: percentOf(covered, count.size), covered, lines: count.size, uncovered, ...(unnamed.length && { unnamed }) });
  }
  found.sort((a, b) => b.uncovered.length - a.uncovered.length || a.name.localeCompare(b.name) || a.file.localeCompare(b.file));
  const covered = found.reduce((n, u) => n + u.covered, 0);
  const lines = found.reduce((n, u) => n + u.lines, 0);
  const total = asked.kind === 'tests' ? {} : { total: { percent: percentOf(covered, lines), covered, lines } };
  return { report: { ...total, stoppedAtGap, crashedOrNotCompiled, units: found }, asked: asked.kind, counts };
}

export interface Verdict {
  minimum: number;
  passed: boolean;
  more: number;
}

const MILLIONTHS = 1_000_000;

export function coverageVerdict({ covered, lines }: CoverageTotal, minimum: number, uncounted: number): Verdict {
  if (uncounted) return { minimum, passed: false, more: 0 };
  const needed = Math.ceil((Math.round(minimum * MILLIONTHS) * lines) / (100 * MILLIONTHS));
  const more = Math.max(0, needed - covered);
  return { minimum, passed: !more, more };
}

export interface RunCoverage extends Coverage {
  base: string;
  uncounted: { file: string; problem: string }[];
  verdict?: Verdict;
}

export interface CoveredRun {
  asked: Asked['kind'];
  named?: readonly SourceUnit[];
  classes: readonly Pick<ClassResult, 'methods' | 'status' | 'coverage'>[];
  includePackages?: boolean;
  minimum?: number;
}

function ownUnits(project: OpenedProject, includePackages: boolean): SourceUnit[] {
  const fakes = new Set<SourceUnit>(fakeClasses(project));
  return [...new Set(project.classes.values()), ...project.triggers].filter((u) => !fakes.has(u) && (includePackages || !u.namespace));
}

export function coverageOfRun(project: OpenedProject, { asked, named, classes, includePackages = false, minimum }: CoveredRun): RunCoverage {
  const hits = classes.flatMap((c) => (c.coverage ? [c.coverage] : []));
  let wanted = named ?? ownUnits(project, includePackages);
  if (asked === 'tests') {
    const ran = new Set(hits.flatMap((h) => Object.keys(h)));
    wanted = wanted.filter((u) => ran.has(u.file));
  }
  const units: CoverageUnit[] = [];
  const uncounted: RunCoverage['uncounted'] = [];
  for (const u of wanted) {
    try {
      const name = u.namespace ? `${u.namespace}.${u.name}` : u.name;
      units.push({ name, kind: u.kind, file: u.file, lines: linesThatCount(u.kind, u.source, u.file), unnamed: unnamedLines(u.kind, u.source, u.file) });
    } catch (err) {
      uncounted.push({ file: slashed(relative(project.base, u.file)), problem: (err as Error).message });
    }
  }
  const coverage = coverageReport({
    root: project.base,
    units,
    hits,
    asked: asked === 'covering' ? { kind: asked, units: units.map((u) => u.name) } : { kind: asked },
    stoppedAtGap: classes.flatMap((c) => c.methods).filter((m) => m.notImplemented).length,
    crashedOrNotCompiled: classes.filter((c) => c.status === 'crash' || c.status === 'compile-error').length,
  });
  const { total } = coverage.report;
  const verdict = minimum !== undefined && total ? coverageVerdict(total, minimum, uncounted.length) : undefined;
  return { ...coverage, base: project.base, uncounted, ...(verdict && { verdict }) };
}
