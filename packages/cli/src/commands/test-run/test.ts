// `napex test`: reads the flags, runs the tests and writes the result as text, JSON, JUnit and LCOV (docs/reference/cli/test.md).

import pc from 'picocolors';
import { runTests, TestRefused, type Opened, type TestEvents, type TestReport, type TestRequest } from '@napex/project/testing';
import { header, sym } from '../../format.ts';
import { CliError, need, UsageError, type Invocation } from '../../invocation.ts';
import { verdictLine } from './coveragetext.ts';
import { junitRequest } from './junit.ts';
import { lcovText } from './lcov.ts';
import { reportFileOf, writeReportFile } from './reportfile.ts';
import { accessHint, classLine, methodLines, oneClassText, severalClassesText } from './testreport.ts';

interface CoverageFlags {
  coverage: boolean;
  minimum?: number;
  lcov?: string;
}

function coverageFlags(inv: Invocation): CoverageFlags {
  const asked = ['--coverage', '--min-coverage', '--lcov'].filter((f) => inv.has(f));
  if (!asked.length) return { coverage: false };
  if (inv.has('--census')) throw new CliError(`${asked[0]} does not go with --census: a census goes on with assumed values, so the lines it runs prove nothing`);
  let minimum: number | undefined;
  if (inv.has('--min-coverage')) {
    if (!inv.has('--all') && !inv.has('--covering')) throw new CliError('--min-coverage needs --all or --covering: a run of chosen tests has no total');
    const text = inv.value('--min-coverage') ?? '';
    minimum = Number(text);
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(text) || minimum > 100) throw new CliError('--min-coverage needs a percentage from 0 to 100');
  }
  return { coverage: true, minimum, lcov: reportFileOf(inv, '--lcov') };
}

function testRequest(inv: Invocation, { coverage, minimum }: CoverageFlags): TestRequest {
  const all = inv.has('--all');
  const jobsFlag = inv.value('--jobs');
  const jobs = jobsFlag === undefined ? undefined : Number(jobsFlag);
  if (jobs !== undefined && (!Number.isInteger(jobs) || jobs < 1)) throw new CliError('--jobs needs a whole number of 1 or more');
  const covering = inv.has('--covering') ? [inv.value('--covering'), ...inv.args].filter((w): w is string => !!w) : undefined;
  if (covering && all) throw new CliError('--covering picks test classes and --all runs every one: give one of them');
  if (covering) need(covering[0]);
  else if (!all) need(inv.args[0]);
  return {
    folder: inv.cwd,
    flags: inv.flags,
    seedDir: inv.value('--seed'),
    targets: inv.args,
    all,
    covering,
    includePackages: inv.has('--include-packages'),
    jobs,
    census: inv.has('--census'),
    coverage,
    minimum,
    trace: inv.has('--trace'),
    debug: inv.verbose,
    allowGaps: inv.has('--allow-gaps'),
  };
}

function jsonOf({ summary, covering, census, coverage, warnings, classes }: TestReport): object {
  return { summary, covering, census, coverage: coverage?.report, warnings, classes: classes.map(({ coverage: _, warnings: __, ...c }) => c) };
}

const warn = (lines: Iterable<string>) => {
  for (const w of lines) console.error(` ${pc.yellow(w)}`);
};

function narrate(request: TestRequest, several: boolean): TestEvents {
  return {
    opened({ notes, seed, classes, workers }: Opened) {
      if (several) console.log(header('test', `${classes} classes${workers > 1 ? `, ${workers} workers` : ''}`));
      for (const n of notes) console.error(pc.dim(` ${n}`));
      if (seed.files) console.error(pc.dim(` seed: ${seed.records} records from ${seed.files} files`));
      warn(seed.warnings);
    },
    classDone(r) {
      if (!several || (request.covering && r.status === 'compile-error')) return;
      console.log(classLine(r));
      if (request.debug || request.trace) for (const l of methodLines(r)) console.log(l);
    },
  };
}

function print(inv: Invocation, report: TestReport, several: boolean): void {
  const options = { cwd: inv.cwd, verbose: inv.verbose };
  if (several) {
    for (const line of severalClassesText(report, options)) console.log(line);
    return;
  }
  warn(new Set(report.classes.flatMap((r) => r.warnings ?? [])));
  const [only] = report.classes;
  if (only!.status === 'crash') {
    console.error(` ${sym.fail} ${only!.error!.message}`);
    for (const line of methodLines(only!)) console.error(line);
    return;
  }
  const { out, hint } = oneClassText(report, options);
  for (const line of out) console.log(line);
  if (hint) console.error(hint);
}

function endCoverage(inv: Invocation, { coverage }: TestReport, lcov: string | undefined): boolean {
  if (!coverage) return true;
  const written = !lcov || writeReportFile(inv, '--lcov', lcov, lcovText(coverage));
  const { verdict, report, uncounted } = coverage;
  if (verdict) (inv.json ? console.error : console.log)(verdictLine(verdict, report.total!, uncounted.map((u) => u.file)));
  return written;
}

export async function testCommand(inv: Invocation): Promise<void> {
  const asked = coverageFlags(inv);
  const junit = junitRequest(inv);
  try {
    const request = testRequest(inv, asked);
    const several = !!request.all || !!request.covering || !!request.census || request.targets!.length > 1;
    const report = await runTests(request, inv.json ? {} : narrate(request, several));
    for (const { file, problem } of report.coverage?.uncounted ?? []) console.error(` ${pc.yellow(`coverage leaves out ${file}: ${problem}`)}`);
    if (inv.json) console.log(JSON.stringify(jsonOf(report), null, 2));
    else print(inv, report, several);
    const lcovWritten = endCoverage(inv, report, asked.lcov);
    const junitWritten = !junit || junit.write(report);
    if (!inv.json && several) {
      const hint = accessHint(report);
      if (hint) console.error(hint);
      warn(new Set(report.classes.flatMap((r) => r.warnings ?? [])));
    }
    process.exitCode = report.passed && lcovWritten && junitWritten ? 0 : 1;
  } catch (err) {
    if (err instanceof UsageError) throw err;
    const { message } = err as Error;
    junit?.stopped(message);
    if (err instanceof CliError) throw err;
    if (err instanceof TestRefused) throw new CliError(message);
    if (inv.json) console.log(JSON.stringify({ error: message }, null, 2));
    else console.error(` ${sym.fail} ${message}`);
    process.exitCode = 1;
  }
}
