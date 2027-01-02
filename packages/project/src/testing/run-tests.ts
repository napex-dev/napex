// One test run, from the targets or the selection to one result that every output is written from (docs/explanation/design/tests.md).
import { censusReport, type CensusReport } from './census.ts';
import { coverageOfRun, type RunCoverage } from './coverage.ts';
import { selectCovering, type Covering } from './covering.ts';
import { findProjectRoot, type OpenedProject } from '../open/index.ts';
import { defaultJobs, runTargets, startPool } from './pool.ts';
import { leavesGreen, summarize, type ClassResult, type RunSummary } from './results.ts';
import { openSession, type SessionOptions } from './session.ts';
import { setupProblems } from './setup-problems.ts';
import { expectedTimes, keepTimes, slowestFirst, workersWorthwhile } from './times.ts';

export interface TestRequest extends SessionOptions {
  targets?: string[];
  all?: boolean;
  covering?: string[];
  includePackages?: boolean;
  jobs?: number;
  minimum?: number;
  allowGaps?: boolean;
}

export interface Opened {
  notes: string[];
  seed: { records: number; files: number; warnings: string[] };
  classes: { target: string; expectedMs?: number }[];
  workers: number;
  fileOf(unit: string, kind: 'class' | 'trigger'): string | undefined;
}

export interface TestEvents {
  opened?(run: Opened): void;
  classStarted?(target: string): void;
  classDone?(result: ClassResult): void;
}

export interface TestReport {
  passed: boolean;
  allowGaps: boolean;
  named: boolean;
  summary: RunSummary & { ms: number };
  covering?: Covering;
  census?: CensusReport;
  coverage?: RunCoverage;
  seedRecords: number;
  warnings: string[];
  classes: ClassResult[];
}

function fileOf(project: OpenedProject, unit: string, kind: 'class' | 'trigger'): string | undefined {
  const parts = unit.toLowerCase().split('.');
  if (kind === 'trigger') return project.triggers.find((t) => t.name.toLowerCase() === parts.at(-1))?.file;
  return (project.classes.get(parts.slice(0, 2).join('.')) ?? project.classes.get(parts[0]!))?.file;
}

export async function runTests(request: TestRequest, events: TestEvents = {}): Promise<TestReport> {
  const start = performance.now();
  const { targets = [], all = false, covering: words, includePackages, minimum, allowGaps = false } = request;
  const options: SessionOptions = { folder: request.folder, seedDir: request.seedDir, flags: request.flags, census: request.census, trace: request.trace, debug: request.debug, coverage: request.coverage, heap: request.heap, timeout: request.timeout };
  const jobsFor = (base: string | undefined, wanted: string[] | 'all') => request.jobs ?? (base ? workersWorthwhile(base, wanted, defaultJobs()) : 1);
  let jobs = words ? 1 : jobsFor(findProjectRoot(request.folder), all ? 'all' : targets);
  const pool = jobs > 1 && !words && (all || targets.length > 1) ? startPool(options, jobs) : undefined;
  let session;
  try {
    session = openSession(options);
  } catch (err) {
    pool?.close();
    throw err;
  }
  const { project } = session;
  const discovered = all || words ? session.discover(includePackages) : targets;
  const selection = words && selectCovering(project, discovered, words, request.folder);
  const selected = selection ? selection.targets : discovered;
  if (words) jobs = jobsFor(project.base, selected);
  const ordered = pool || selection ? slowestFirst(project.base, selected) : selected;
  events.opened?.({
    notes: project.notes,
    seed: { records: session.orgDataCount, files: session.seedFiles, warnings: session.seedWarnings },
    classes: expectedTimes(project.base, ordered).map((expectedMs, i) => ({ target: ordered[i]!, expectedMs })),
    workers: Math.min(jobs, ordered.length),
    fileOf: (unit, kind) => fileOf(project, unit, kind),
  });
  const classes = await runTargets(options, ordered, jobs, (r) => events.classDone?.(r), session, pool, (target) => events.classStarted?.(target));
  keepTimes(project.base, classes);
  classes.sort((a, b) => a.className.localeCompare(b.className));
  const coverage = request.coverage ? coverageOfRun(project, { asked: all ? 'all' : selection ? 'covering' : 'tests', named: selection?.selected, classes, includePackages, minimum }) : undefined;
  const named = !all && !words;
  const counting = named ? classes : classes.filter((r) => r.status !== 'empty');
  return {
    passed: counting.length > 0 && counting.every((r) => leavesGreen(r, allowGaps)) && (coverage?.verdict?.passed ?? true),
    allowGaps,
    named,
    summary: { ...summarize(classes, setupProblems(project, classes)), ms: Math.round(performance.now() - start) },
    ...(selection && { covering: { units: selection.units, uncovered: selection.uncovered } }),
    ...(request.census && { census: censusReport(classes) }),
    ...(coverage && { coverage }),
    seedRecords: session.orgDataCount,
    warnings: [...new Set([...project.notes, ...session.seedWarnings, ...classes.flatMap((r) => r.warnings ?? [])])],
    classes,
  };
}
