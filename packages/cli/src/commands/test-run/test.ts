// `napex test`: reads the flags, runs the tests and writes the result as text, JSON, JUnit and LCOV (docs/reference/cli/test.md).

import pc from 'picocolors';
import { runTests, TestRefused, type Opened, type TestEvents, type TestReport, type TestRequest } from '@napex/project/testing';
import { sym } from '../../format.ts';
import { limitMode } from '../limitmode.ts';
import { CliError, need, UsageError, type Invocation } from '../../invocation.ts';
import { verdictLine } from './coveragetext.ts';
import { junitRequest } from './junit.ts';
import { lcovText } from './lcov.ts';
import { reportFileOf, writeReportFile } from './reportfile.ts';
import { liveInTerminal, noLive, type Live } from './live.ts';
import { accessHint, classLine, crashBlock, failureBlock, failureLine, isCompileError, methodLines, oneClassText, severalClassesText, gapLines, leftOutBlock, verdictLines, warningLines } from './testreport.ts';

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

const DEFAULT_TIMEOUT = 60;

function timeoutOf(inv: Invocation): number | undefined {
  const given = inv.value('--timeout') ?? String(DEFAULT_TIMEOUT);
  if (given === 'off') return undefined;
  if (!/^\d+(\.\d+)?$/.test(given) || Number(given) === 0) throw new CliError(`--timeout needs a number of seconds above 0, or off, got ${given}`);
  return Number(given);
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
    heap: limitMode(inv, '--heap'),
    timeout: timeoutOf(inv),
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

const SHOWN_IN_FULL = 20;

interface Narration {
  events: TestEvents;
  fileOf: Opened['fileOf'];
}

function narrate(request: TestRequest, several: boolean, cwd: string, live: Live): Narration {
  let shown = 0;
  const narration: Narration = {
    fileOf: () => undefined,
    events: {
      opened(run) {
        narration.fileOf = run.fileOf;
        live.above(() => {
          for (const n of run.notes) console.error(pc.dim(` ${n}`));
          if (run.seed.files) console.error(pc.dim(` seed: ${run.seed.records} records from ${run.seed.files} files`));
          warn(run.seed.warnings);
          if (several) console.log('');
        });
        live.opened(run);
      },
      classStarted: (target) => live.started(target),
      classDone(r) {
        live.done(r);
        if (!several || (request.covering && r.status === 'compile-error')) return;
        const places = { cwd, fileOf: narration.fileOf };
        const lines = request.debug || request.trace ? [classLine(r), ...methodLines(r)] : [];
        if (r.status === 'crash') lines.push(crashBlock(r));
        for (const m of r.methods) if (m.outcome === 'Fail' && !m.notImplemented && !isCompileError(m)) lines.push(request.debug || shown++ < SHOWN_IN_FULL ? failureBlock(m, places, r.className) : failureLine(m, r.className));
        if (lines.length) live.above(() => console.log(lines.join('\n')));
      },
    },
  };
  return narration;
}

function print(inv: Invocation, report: TestReport, several: boolean, fileOf: Opened['fileOf']): void {
  const options = { cwd: inv.cwd, verbose: inv.verbose, fileOf };
  if (!several && report.classes[0]!.status === 'crash') return console.error(`\n${crashBlock(report.classes[0]!)}`);
  for (const line of several ? severalClassesText(report, options) : oneClassText(report, options)) console.log(line);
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
  let live = noLive;
  try {
    const request = testRequest(inv, asked);
    const several = !!request.all || !!request.covering || !!request.census || request.targets!.length > 1;
    if (!inv.json) live = await liveInTerminal();
    const narration = narrate(request, several, inv.cwd, live);
    const report = await runTests(request, inv.json ? {} : narration.events);
    live.stop();
    for (const { file, problem } of report.coverage?.uncounted ?? []) console.error(` ${pc.yellow(`coverage leaves out ${file}: ${problem}`)}`);
    if (inv.json) console.log(JSON.stringify(jsonOf(report), null, 2));
    else print(inv, report, several, narration.fileOf);
    const lcovWritten = endCoverage(inv, report, asked.lcov);
    const junitWritten = !junit || junit.write(report);
    if (!inv.json) {
      const hint = accessHint(report);
      if (hint) console.error(hint);
      console.log(verdictLines(report));
      if (several) for (const line of leftOutBlock(report, inv.verbose)) console.log(line);
      if (several && !report.census) for (const line of gapLines(report, inv.verbose)) console.log(line);
      for (const line of warningLines(report.classes.flatMap((r) => r.warnings ?? []), inv.verbose)) console.error(line);
    }
    process.exitCode = report.passed && lcovWritten && junitWritten ? 0 : 1;
  } catch (err) {
    live.stop();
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
