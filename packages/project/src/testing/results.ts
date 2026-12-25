// What a test run answers about each class and how classes add up.
import type { CensusHit } from '@napex/apex-model';
import { ApexSyntaxError, TestRunError, type DebugLine, type TestRun } from '@napex/apex-interpreter';

export interface MethodSummary {
  name: string;
  outcome: 'Pass' | 'Fail';
  message: string | null;
  stackTrace: string | null;
  ms: number;
  notImplemented?: string;
  seeAllData?: true;
  census?: CensusHit[];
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
      ...(m.notImplemented ? { notImplemented: m.notImplemented } : {}),
      ...(m.seeAllData ? { seeAllData: true as const } : {}),
      ...(m.census ? { census: m.census } : {}),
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

export function featureOf(message: string): string {
  return message
    .replace(/\s*\((?:\/|[A-Za-z]:)[^()]*:\d+(?::\d+)?\)\s*$/, '')
    .replace(/^not implemented:\s*/i, '')
    .replace(/'[a-zA-Z0-9]{15}(?:[a-zA-Z0-9]{3})?'/g, "'<id>'")
    .trim();
}

interface Gap {
  feature: string;
  classes: number;
  methods: number;
  example: string;
}

export interface RunSummary {
  classes: number;
  passing: number;
  failing: number;
  notImplemented: number;
  empty: number;
  compileErrors: number;
  crashed: number;
  methods: { total: number; pass: number; fail: number; notImplemented: number };
  gaps: Gap[];
}

export function summarize(results: ClassResult[]): RunSummary {
  const count = (s: ClassStatus) => results.filter((r) => r.status === s).length;
  const all = results.flatMap((r) => r.methods);
  const gaps = new Map<string, { classes: Set<string>; methods: number; example: string }>();
  const add = (feature: string, cls: string, example: string, methods = 1) => {
    const g = gaps.get(feature) ?? { classes: new Set<string>(), methods: 0, example };
    g.classes.add(cls);
    g.methods += methods;
    gaps.set(feature, g);
  };
  for (const r of results) {
    for (const m of r.methods) if (m.notImplemented) add(featureOf(m.notImplemented), r.className, r.className);
    if (r.status === 'compile-error') add(`compile error: ${featureOf(r.compileProblem ?? '')}`, r.className, r.className);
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
    methods: { total: all.length, pass: all.filter((m) => m.outcome === 'Pass').length, fail: all.filter((m) => m.outcome === 'Fail').length - notImpl, notImplemented: notImpl },
    gaps: [...gaps.entries()]
      .map(([feature, g]) => ({ feature, classes: g.classes.size, methods: g.methods, example: g.example }))
      .sort((a, b) => b.classes - a.classes || b.methods - a.methods || a.feature.localeCompare(b.feature)),
  };
}

