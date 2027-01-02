// What a test run answers about each class and how classes add up.
import type { CensusHit, Leavable } from '@napex/apex-model';
import { ApexSyntaxError, TestRunError, type DebugLine, type TestRun } from '@napex/apex-interpreter';
import { featureOf, stoppedBy, type SetupProblem, type StoppedBy } from './stops.ts';

export interface MethodSummary {
  name: string;
  outcome: 'Pass' | 'Fail';
  message: string | null;
  stackTrace: string | null;
  ms: number;
  notImplemented?: string;
  stoppedBy?: StoppedBy;
  timedOut?: true;
  canLeaveOut?: Leavable;
  leftOut?: Leavable[];
  seeAllData?: true;
  census?: CensusHit[];
  peakHeap?: number;
  debug?: DebugLine[];
}

type ClassStatus = 'pass' | 'fail' | 'not-implemented' | 'compile-error' | 'crash' | 'empty';

export interface ClassResult {
  target: string;
  className: string;
  status: ClassStatus;
  methods: MethodSummary[];
  compileProblem: string | null;
  error: { message: string; frames: string[] } | null;
  ms: number;
  warnings?: string[];
  coverage?: Record<string, number[]>;
}

const unrun = (target: string, className: string): ClassResult => ({ target, className, status: 'empty', methods: [], compileProblem: null, error: null, ms: 0 });

function linesOf(debug: DebugLine[] | undefined, all: boolean): { debug?: DebugLine[] } {
  const kept = (all ? debug : debug?.filter((d) => d.level === 'TRACE')) ?? [];
  return kept.length ? { debug: kept } : {};
}

export function resultOfRun(target: string, run: TestRun, allDebug = false): ClassResult {
  return finish({
    ...unrun(target, run.className),
    compileProblem: run.compileProblem,
    methods: run.methods.map((m) => ({
      name: m.name,
      outcome: m.outcome,
      message: m.message,
      stackTrace: m.stackTrace,
      ms: m.ms ?? 0,
      ...(m.notImplemented ? { notImplemented: m.notImplemented, stoppedBy: stoppedBy(m.gapKind) } : {}),
      ...(m.timedOut ? { timedOut: m.timedOut } : {}),
      ...(m.canLeaveOut ? { canLeaveOut: m.canLeaveOut } : {}),
      ...(m.leftOut ? { leftOut: m.leftOut } : {}),
      ...(m.seeAllData ? { seeAllData: true as const } : {}),
      ...(m.census ? { census: m.census } : {}),
      ...(m.peakHeap === undefined ? {} : { peakHeap: m.peakHeap }),
      ...linesOf(m.debug, allDebug),
    })),
    ...(run.compiled ? {} : { status: 'compile-error' as const }),
    ...(run.coverage ? { coverage: run.coverage } : {}),
  });
}

export function resultOfError(target: string, className: string, err: unknown): ClassResult {
  if (err instanceof ApexSyntaxError) return { ...unrun(target, className), compileProblem: err.message, status: 'compile-error' };
  if (err instanceof TestRunError) return { ...unrun(target, className), status: 'crash', error: { message: err.message, frames: [] } };
  const e = err instanceof Error ? err : new Error(String(err));
  const frames = (e.stack ?? '').split('\n').filter((l) => /^\s*at /.test(l)).slice(0, 6).map((l) => l.trim());
  return { ...unrun(target, className), status: 'crash', error: { message: `${e.name}: ${e.message}`, frames } };
}

function finish(r: ClassResult): ClassResult {
  if (r.status === 'crash' || r.status === 'compile-error') return r;
  const failed = r.methods.filter((m) => m.outcome === 'Fail');
  const status: ClassStatus = !r.methods.length ? 'empty' : failed.some((m) => !m.notImplemented) ? 'fail' : failed.length ? 'not-implemented' : 'pass';
  return { ...r, status };
}

export const leavesGreen = (r: ClassResult, allowGaps: boolean): boolean => r.status === 'pass' || (allowGaps && r.status === 'not-implemented');

interface Gap {
  feature: string;
  kind: StoppedBy | 'compile-error';
  classes: number;
  methods: number;
  example: string;
  canLeaveOut?: Leavable;
}

export interface RunSummary {
  classes: number;
  passing: number;
  failing: number;
  notImplemented: number;
  empty: number;
  compileErrors: number;
  crashed: number;
  methods: { total: number; pass: number; fail: number; notImplemented: number; setup: number; leftOut: number };
  gaps: Gap[];
  setup: SetupProblem[];
}

export function summarize(results: ClassResult[], setup: SetupProblem[] = []): RunSummary {
  const count = (s: ClassStatus) => results.filter((r) => r.status === s).length;
  const all = results.flatMap((r) => r.methods);
  const gaps = new Map<string, { kind: Gap['kind']; classes: Set<string>; methods: number; example: string; canLeaveOut?: Leavable }>();
  const add = (feature: string, cls: string, kind: Gap['kind'], canLeaveOut?: Leavable) => {
    const g = gaps.get(feature) ?? { kind, classes: new Set<string>(), methods: 0, example: cls, canLeaveOut };
    g.classes.add(cls);
    g.methods++;
    if (g.canLeaveOut !== canLeaveOut) g.canLeaveOut = undefined;
    gaps.set(feature, g);
  };
  for (const r of results) {
    for (const m of r.methods) if (m.notImplemented) add(featureOf(m.notImplemented), r.className, m.stoppedBy ?? 'gap', m.canLeaveOut);
    if (r.status === 'compile-error') add(`compile error: ${featureOf(r.compileProblem ?? '')}`, r.className, 'compile-error');
  }
  const notImpl = all.filter((m) => m.notImplemented).length;
  return {
    classes: results.length,
    passing: count('pass'),
    failing: count('fail'),
    notImplemented: count('not-implemented'),
    empty: count('empty'),
    compileErrors: count('compile-error'),
    crashed: count('crash'),
    methods: { total: all.length, pass: all.filter((m) => m.outcome === 'Pass').length, fail: all.filter((m) => m.outcome === 'Fail').length - notImpl, notImplemented: notImpl, setup: all.filter((m) => m.stoppedBy === 'setup').length, leftOut: all.filter((m) => m.leftOut).length },
    setup,
    gaps: [...gaps.entries()]
      .map(([feature, g]) => ({ feature, kind: g.kind, classes: g.classes.size, methods: g.methods, example: g.example, ...(g.canLeaveOut && { canLeaveOut: g.canLeaveOut }) }))
      .sort((a, b) => b.classes - a.classes || b.methods - a.methods || a.feature.localeCompare(b.feature)),
  };
}

