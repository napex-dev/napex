// What `napex test` does for coverage (docs/explanation/design/coverage.md): reads its flags, takes the units of the opened project, and prints the report, the verdict on a minimum and the LCOV file.

import { join } from 'node:path';
import { shownPath } from './shownpath.ts';
import pc from 'picocolors';
import { fakeClasses, type OpenedProject, type SourceUnit } from '@napex/project';
import { linesThatCount } from '@napex/runtime';
import { coverageReport, type Coverage, type CoverageUnit } from './coveragereport.ts';
import { coverageText, coverageVerdict } from './coveragetext.ts';
import { CliError, type Invocation } from './invocation.ts';
import { lcovText } from './lcov.ts';
import { reportFileOf, writeReportFile } from './reportfile.ts';
import type { ClassStatus } from './testrun.ts';

export interface CoverageRequest {
  minimum?: number;
  /** The LCOV file to write, from the working folder. */
  lcov?: string;
}

/** The coverage flags of a command line; undefined when none asks for coverage. Throws on flags that cannot go together, before any work. */
export function coverageRequest(inv: Invocation): CoverageRequest | undefined {
  const asked = ['--coverage', '--min-coverage', '--lcov'].filter((f) => inv.has(f));
  if (!asked.length) return undefined;
  if (inv.has('--census')) throw new CliError(`${asked[0]} does not go with --census: a census goes on with assumed values, so the lines it runs prove nothing`);
  const request: CoverageRequest = {};
  if (inv.has('--min-coverage')) {
    if (!inv.has('--all') && !inv.has('--covering')) throw new CliError('--min-coverage needs --all or --covering: a run of chosen tests has no total');
    const text = inv.value('--min-coverage') ?? '';
    const minimum = Number(text);
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(text) || minimum > 100) throw new CliError('--min-coverage needs a percentage from 0 to 100');
    request.minimum = minimum;
  }
  request.lcov = reportFileOf(inv, '--lcov');
  return request;
}

/** A test class as it ran: what a `ClassResult` of several and a `TestRun` of one both hold. */
export interface RanClass {
  methods: readonly { notImplemented?: string }[];
  status?: ClassStatus;
  coverage?: Record<string, number[]>;
}

/** What a finished run knows that its report needs. */
export interface FinishedRun {
  asked: 'all' | 'covering' | 'tests';
  /** With --covering, the classes and triggers it named: the report holds these. */
  named?: readonly SourceUnit[];
  classes: readonly RanClass[];
}

export interface RunCoverage extends Coverage {
  /** The files left out of the report because they do not parse, as named from the project's folder. */
  uncounted: string[];
}

/** The project's own classes and triggers, and with `includePackages` those of its namespaced folders. A package's fakes are never among them. */
function ownUnits(project: OpenedProject, includePackages: boolean): SourceUnit[] {
  const fakes = new Set<SourceUnit>(fakeClasses(project));
  return [...new Set(project.classes.values()), ...project.triggers].filter((u) => !fakes.has(u) && (includePackages || !u.namespace));
}

/** The report of a run. A unit that does not parse is named on stderr. */
export function runCoverage(inv: Invocation, project: OpenedProject, { asked, named, classes }: FinishedRun): RunCoverage {
  const hits = classes.flatMap((c) => (c.coverage ? [c.coverage] : []));
  let wanted = named ?? ownUnits(project, inv.has('--include-packages'));
  if (asked === 'tests') {
    // Only what ran is reported, so only those files are read.
    const ran = new Set(hits.flatMap((h) => Object.keys(h)));
    wanted = wanted.filter((u) => ran.has(u.file));
  }
  const units: CoverageUnit[] = [];
  const uncounted: string[] = [];
  for (const u of wanted) {
    try {
      const name = u.namespace ? `${u.namespace}.${u.name}` : u.name;
      units.push({ name, kind: u.kind, file: u.file, lines: linesThatCount(u.kind, u.source, u.file) });
    } catch (err) {
      const file = shownPath(project.base, u.file);
      uncounted.push(file);
      console.error(` ${pc.yellow(`coverage leaves out ${file}: ${(err as Error).message}`)}`);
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
  return { ...coverage, uncounted };
}

/** The report as the terminal shows it, each path as it is reached from the working folder. */
export function coverageBlock(inv: Invocation, project: OpenedProject, coverage: Coverage): string {
  return coverageText(coverage, { verbose: inv.verbose, columns: process.stdout.columns, pathOf: (file) => shownPath(inv.cwd, join(project.base, file)) });
}

/**
 * What follows the report: the verdict on the minimum and the LCOV file. False when the run fails for either.
 * With --json stdout holds only the JSON, so both are told on stderr.
 */
export function endCoverage(inv: Invocation, { minimum, lcov }: CoverageRequest, coverage: RunCoverage): boolean {
  const say = inv.json ? console.error : console.log;
  let passed = !lcov || writeReportFile(inv, '--lcov', lcov, lcovText(coverage));
  const { total } = coverage.report;
  if (minimum !== undefined && total) {
    const verdict = coverageVerdict(total, minimum, coverage.uncounted);
    say(verdict.line);
    passed &&= verdict.passed;
  }
  return passed;
}
