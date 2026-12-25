// One test run, from the targets or the selection to one result that every output is written from (docs/explanation/design/tests.md).
import { censusReport, type CensusReport } from './census.ts';
import { coverageOfRun, type RunCoverage } from './coverage.ts';
import { selectCovering, type Covering } from './covering.ts';
import { defaultJobs, runTargets, startPool } from './pool.ts';
import { leavesGreen, summarize, type ClassResult, type RunSummary } from './results.ts';
import { openSession, type SessionOptions } from './session.ts';
import { keepTimes, slowestFirst } from './times.ts';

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
  classes: number;
  workers: number;
}

export interface TestEvents {
  opened?(run: Opened): void;
  classDone?(result: ClassResult): void;
}

export interface TestReport {
  passed: boolean;
  allowGaps: boolean;
  summary: RunSummary & { ms: number };
  covering?: Covering;
  census?: CensusReport;
  coverage?: RunCoverage;
  seedRecords: number;
  warnings: string[];
  classes: ClassResult[];
}

export async function runTests(request: TestRequest, events: TestEvents = {}): Promise<TestReport> {
  const start = performance.now();
  const { targets = [], all = false, covering: words, includePackages, jobs = defaultJobs(), minimum, allowGaps = false } = request;
  const options: SessionOptions = { folder: request.folder, seedDir: request.seedDir, flags: request.flags, census: request.census, trace: request.trace, debug: request.debug, coverage: request.coverage };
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
  const ordered = pool || selection ? slowestFirst(project.base, selected) : selected;
  events.opened?.({
    notes: project.notes,
    seed: { records: session.orgDataCount, files: session.seedFiles, warnings: session.seedWarnings },
    classes: ordered.length,
    workers: Math.min(jobs, ordered.length),
  });
  const classes = await runTargets(options, ordered, jobs, (r) => events.classDone?.(r), session, pool);
  keepTimes(project.base, classes);
  classes.sort((a, b) => a.className.localeCompare(b.className));
  const coverage = request.coverage ? coverageOfRun(project, { asked: all ? 'all' : selection ? 'covering' : 'tests', named: selection?.selected, classes, includePackages, minimum }) : undefined;
  return {
    passed: classes.length > 0 && classes.every((r) => leavesGreen(r, allowGaps)) && (coverage?.verdict?.passed ?? true),
    allowGaps,
    summary: { ...summarize(classes), ms: Math.round(performance.now() - start) },
    ...(selection && { covering: { units: selection.units, uncovered: selection.uncovered } }),
    ...(request.census && { census: censusReport(classes) }),
    ...(coverage && { coverage }),
    seedRecords: session.orgDataCount,
    warnings: [...new Set([...project.notes, ...session.seedWarnings, ...classes.flatMap((r) => r.warnings ?? [])])],
    classes,
  };
}
