// Running test classes: one class, several, or every one of a project, in this
// process or on worker threads. Each class gets a runtime of its own, built from
// nothing, so it starts from what a fresh `napex test` process starts from
// (org data, statics, limits, async queues, mocks); only the read-only inputs of
// the assembled run are shared (docs/explanation/design/project.md).

import { assembleRun, openProject, readOrgData, type OpenedProject, type ProjectFlags } from '@napex/project';
import type { CensusHit } from '@napex/plugin-api';
import { ApexSyntaxError, TestRunError, type TestRun } from '@napex/runtime';
import { CheckCache } from '@napex/types';
import { CliError } from './invocation.ts';

/** How to open a project; plain data, so a worker can open its own copy. */
export interface SessionOptions {
  /** The folder the sfdx project is found from, walking up; the working folder when not given. */
  folder?: string;
  /** The folder of `<SObject>.csv` files: the org's existing data (docs/explanation/design/data.md). */
  seedDir?: string;
  /** The flags .napexrc and the command line gave the project (resolved once, so a worker re-reads no file). */
  flags?: ProjectFlags;
  /** A gap census run (docs/explanation/design/tests.md): each method goes on past its Gaps and reports them. */
  census?: boolean;
  /** A coverage run (docs/explanation/design/coverage.md): each class result holds the lines its tests hit. */
  coverage?: boolean;
}

export interface MethodSummary {
  name: string;
  outcome: 'Pass' | 'Fail';
  message: string | null;
  /** A failure's stack trace, innermost frame first. */
  stackTrace: string | null;
  ms: number;
  notImplemented?: string;
  seeAllData?: true;
  /** A census run only: the Gaps the method ran past. */
  census?: CensusHit[];
}

export type ClassStatus = 'pass' | 'fail' | 'not-implemented' | 'compile-error' | 'crash' | 'empty';

export interface ClassResult {
  /** The class as asked for, with its methods when only some were. */
  target: string;
  className: string;
  status: ClassStatus;
  methods: MethodSummary[];
  compileProblem: string | null;
  /** The runner's own failure (a JS exception, a stack overflow), not the test's. */
  error: { message: string; frames: string[] } | null;
  ms: number;
  /** What the class's saves warned about, each once: a rule of the org that is not in source did not run (docs/explanation/design/project.md). */
  warnings?: string[];
  /** A coverage run only: the lines hit of each source file (`TestRun.coverage`). Read into the report, and kept out of `--json`'s classes. */
  coverage?: Record<string, number[]>;
}

/** True if the class declaration carries @IsTest (the annotations before its first `class`). */
export function isTestClass(source: string): boolean {
  const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\\n])*'/gm, ' ');
  const head = /\bclass\b/i.exec(code);
  return !!head && /@istest\b/i.test(code.slice(0, head.index));
}

/** "ns.FooTest" names a class; "FooTest.a,b" (or "ns.FooTest.a") names methods after the last dot. */
export function parseTarget(project: OpenedProject, target: string): { className: string; methods?: string[] } {
  const dot = target.lastIndexOf('.');
  if (dot < 0 || project.classes.has(target.toLowerCase())) return { className: target };
  return { className: target.slice(0, dot), methods: target.slice(dot + 1).split(',').map((m) => m.trim()).filter(Boolean) };
}

export interface Session {
  project: OpenedProject;
  orgDataCount: number;
  seedFiles: number;
  warnings: string[];
  /** The project's @IsTest classes, by name. Vendor and namespaced sources only with includePackages. */
  discover(includePackages?: boolean): string[];
  /** Runs one test class (or "Class.method,method") on a runtime of its own. Never throws. */
  run(target: string): ClassResult;
}

/** The sfdx project around the options' folder (docs/explanation/design/project.md). */
export function projectFor(opts: Pick<SessionOptions, 'folder' | 'flags'>): OpenedProject {
  return openProject(opts.folder ?? process.cwd(), opts.flags);
}

/** `projectFor`, where a project that cannot be opened is the usage error it is for every command (exit 2). */
function projectOrStop(opts: SessionOptions): OpenedProject {
  try {
    return projectFor(opts);
  } catch (err) {
    throw new CliError((err as Error).message);
  }
}

export function openSession(opts: SessionOptions): Session {
  const project = projectOrStop(opts);
  const data = readOrgData(project, opts.seedDir);
  // One check cache for the session's runtimes: a class most test classes reach is checked once.
  const checkCache = !process.env.NAPEX_NO_CACHE ? new CheckCache() : undefined;
  const assembled = assembleRun(project, { seed: data.records, checkCache, census: opts.census, coverage: opts.coverage });

  return {
    project,
    orgDataCount: assembled.orgData.length,
    seedFiles: data.files,
    warnings: [...project.notes, ...data.warnings],
    discover(includePackages = false) {
      const names = new Set<string>();
      for (const c of new Set(project.classes.values())) {
        if ((c.namespace && !includePackages) || !isTestClass(c.source)) continue;
        names.add(c.namespace ? `${c.namespace}.${c.name}` : c.name);
      }
      return [...names].sort((a, b) => a.localeCompare(b));
    },
    run(target) {
      const start = performance.now();
      const { className, methods } = parseTarget(project, target);
      const warned = new Set<string>();
      const done = (r: ClassResult): ClassResult => ({ ...r, ms: Math.round(performance.now() - start), ...(warned.size ? { warnings: [...warned] } : {}) });
      try {
        const run = assembled.forClass(className, (w) => warned.add(w)).runTests(className, methods);
        return done(resultOfRun(target, run));
      } catch (err) {
        return done(resultOfError(target, className, err));
      }
    },
  };
}

const unrun = (target: string, className: string): ClassResult => ({ target, className, status: 'empty', methods: [], compileProblem: null, error: null, ms: 0 });

/** A class's test run as plain data: what a worker thread sends and the reports read. `ms` is the caller's to set. */
export function resultOfRun(target: string, run: TestRun): ClassResult {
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
    })),
    ...(run.compiled ? {} : { status: 'compile-error' as const }),
    ...(run.coverage ? { coverage: run.coverage } : {}),
  });
}

/** The result of a class whose run threw: it does not parse, it was not there to run, or the runner itself failed. */
export function resultOfError(target: string, className: string, err: unknown): ClassResult {
  if (err instanceof ApexSyntaxError) return { ...unrun(target, className), compileProblem: err.message, status: 'compile-error' };
  // What was asked for cannot be run: the message says it, and where the runner raised it says nothing more.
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

/** Whether a class leaves its run green: it passed, or with --allow-gaps only Gaps stopped it. */
export const leavesGreen = (r: ClassResult, allowGaps: boolean): boolean => r.status === 'pass' || (allowGaps && r.status === 'not-implemented');

// ---------- Summary ----------

/** A not-implemented message without what differs between occurrences: location, Id literals. */
export function featureOf(message: string): string {
  return message
    .replace(/\s*\((?:\/|[A-Za-z]:)[^()]*:\d+(?::\d+)?\)\s*$/, '')
    .replace(/^not implemented:\s*/i, '')
    .replace(/'[a-zA-Z0-9]{15}(?:[a-zA-Z0-9]{3})?'/g, "'<id>'")
    .trim();
}

export interface Gap {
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

