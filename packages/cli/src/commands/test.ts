// `napex test <TestClass[.method,method]>`: one test class, or some of its methods, as the org's test runner would (docs/explanation/design/tests.md); several classes go to test-many.

import pc from 'picocolors';
import { assembleRun } from '@napex/project';
import { ApexSyntaxError, TestRunError } from '@napex/runtime';
import { coverageBlock, coverageRequest, endCoverage, runCoverage, type CoverageRequest } from '../coveragerun.ts';
import { debugBlock, header, sym, testBlock } from '../format.ts';
import { need, UsageError, type Invocation } from '../invocation.ts';
import { junitRequest, type Junit } from '../junitrun.ts';
import { leavesGreen, parseTarget, resultOfError, resultOfRun } from '../testrun.ts';
import { accessHint } from '../testreport.ts';
import { testManyCommand } from './test-many.ts';
import { loadSeed, openOrFail, warningsOf } from './support.ts';

export async function testCommand(inv: Invocation): Promise<void> {
  const request = coverageRequest(inv);
  const junit = junitRequest(inv);
  try {
    // A census is a report over classes, so a census of one class is a run of several.
    if (inv.has('--all') || inv.args.length > 1 || inv.has('--census') || inv.has('--covering')) await testManyCommand(inv, request, junit);
    else testOne(inv, request, junit);
  } catch (err) {
    // A command line that is wrong may leave the file alone.
    if (!(err instanceof UsageError)) junit?.stopped((err as Error).message);
    throw err;
  }
}

function testOne(inv: Invocation, request?: CoverageRequest, junit?: Junit): void {
  const target = need(inv.args[0]);
  const start = performance.now();
  const project = openOrFail(inv);
  const seed = loadSeed(inv, project, junit?.stopped);
  if (!seed) return;
  const warnings = warningsOf(inv);
  const assembled = assembleRun(project, { seed, coverage: !!request });
  const { className, methods } = parseTarget(project, target);
  try {
    const run = assembled.forClass(className, warnings.warn).runTests(className, methods);
    warnings.print();
    const elapsed = performance.now() - start;
    const failed = run.methods.filter((m) => m.outcome === 'Fail');
    const coverage = request && runCoverage(inv, project, { asked: 'tests', classes: [{ ...run, ...(run.compiled ? {} : { status: 'compile-error' as const }) }] });
    if (inv.json) {
      // The report takes the place of the run's hits.
      console.log(JSON.stringify({ ...run, ms: Math.round(elapsed), methods: run.methods.map(({ debug, ...m }) => (inv.verbose ? { ...m, debug } : m)), coverage: coverage?.report }, null, 2));
    } else {
      console.log(header('test', `${run.className}  ${run.methods.length} methods`));
      if (!run.compiled) console.log(` ${sym.fail} ${pc.red('compile error')} ${pc.dim(run.compileProblem ?? '')}`);
      for (const m of run.methods) {
        console.log(testBlock([m], ' '));
        if (inv.verbose && m.debug?.length) console.log(debugBlock(m.debug, '      '));
      }
      const gaps = failed.filter((m) => m.notImplemented).length;
      const parts = [
        pc.green(`${run.methods.length - failed.length} pass`),
        failed.length - gaps ? pc.red(pc.bold(`${failed.length - gaps} fail`)) : pc.dim('0 fail'),
        gaps ? pc.yellow(`${gaps} not implemented`) : pc.dim('0 not implemented'),
      ];
      console.log(`\n ${parts.join(pc.dim(' · '))}  ${pc.dim(`${Math.round(elapsed)} ms`)}`);
      const hint = accessHint(failed.map((m) => m.message));
      if (hint) console.error(hint);
      if (!assembled.orgData.length && run.methods.some((m) => m.seeAllData)) {
        console.log(pc.yellow(`\n SeeAllData=true tests ran against an empty org. To give them the org's data, export it as <SObject>.csv files and pass --seed <dir>.`));
      }
      if (coverage) console.log(`\n${coverageBlock(inv, project, coverage)}`);
    }
    const reached = !coverage || endCoverage(inv, request!, coverage);
    const result = { ...resultOfRun(target, run), ms: elapsed };
    const written = !junit || junit.write([result]);
    process.exitCode = leavesGreen(result, inv.has('--allow-gaps')) && reached && written ? 0 : 1;
  } catch (err) {
    const expected = err instanceof ApexSyntaxError || err instanceof TestRunError;
    if (expected) {
      if (inv.json) console.log(JSON.stringify({ error: err.message }, null, 2));
      else console.error(` ${sym.fail} ${err.message}`);
    }
    // The file is written for a run that could not finish too: a CI would else show nothing, or an older run.
    junit?.write([{ ...resultOfError(target, className, err), ms: performance.now() - start }]);
    if (!expected) throw err;
    process.exitCode = 1;
  }
}
