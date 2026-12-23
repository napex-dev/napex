// `napex test --all`, `napex test A B ...` and `napex test --covering X`: several test classes, each on a runtime of its own, one line per class, then a summary and the gaps that block the most classes. --jobs n spreads them over n worker threads.

import pc from 'picocolors';
import { accessHint, classLine, methodLines, summaryBlock } from '../testreport.ts';
import { censusReport, censusText } from '../censusreport.ts';
import { coverageBlock, endCoverage, runCoverage, type CoverageRequest } from '../coveragerun.ts';
import { compileErrorLines, coveringNote, selectCovering } from '../covering.ts';
import { leavesGreen, openSession, summarize, type ClassResult } from '../testrun.ts';
import { defaultJobs, runTargets, startPool } from '../testpool.ts';
import { keepTimes, slowestFirst } from '../testtimes.ts';
import { header, sym } from '../format.ts';
import { CliError, need, type Invocation } from '../invocation.ts';
import type { Junit } from '../junitrun.ts';

export async function testManyCommand(inv: Invocation, request?: CoverageRequest, junit?: Junit): Promise<void> {
  const start = performance.now();
  const opts = { folder: inv.cwd, seedDir: inv.value('--seed'), flags: inv.flags, census: inv.has('--census'), coverage: !!request };
  const jobsFlag = inv.value('--jobs');
  const jobs = jobsFlag === undefined ? defaultJobs() : Number(jobsFlag);
  if (!Number.isInteger(jobs) || jobs < 1) throw new CliError('--jobs needs a whole number of 1 or more');
  const all = inv.has('--all');
  const toCover = inv.has('--covering') ? [inv.value('--covering'), ...inv.args].filter((w) => !!w).map((w) => w!) : undefined;
  if (toCover && all) throw new CliError('--covering picks test classes and --all runs every one: give one of them');
  if (toCover) need(toCover[0]);
  // The workers open the project while this thread does: started now, before the classes are known.
  // --covering most often selects a few classes, so its workers wait until those are known.
  const pool = jobs > 1 && !toCover && (all || inv.args.length > 1) ? startPool(opts, jobs) : undefined;
  let session;
  try {
    session = openSession(opts);
  } catch (err) {
    pool?.close();
    if (err instanceof CliError) throw err;
    if (inv.json) console.log(JSON.stringify({ error: (err as Error).message }, null, 2));
    else console.error(` ${sym.fail} ${(err as Error).message}`);
    junit?.stopped((err as Error).message);
    process.exitCode = 1;
    return;
  }
  const discovered = all || toCover ? session.discover(inv.has('--include-packages')) : inv.args;
  const covering = toCover && selectCovering(session.project, discovered, toCover, inv.cwd);
  const named = covering?.targets ?? discovered;
  // Test times are kept in the user cache folder, never in the project (docs/explanation/design/project.md).
  const base = session.project?.base;
  const targets = (pool || covering) && base ? slowestFirst(base, named) : named;
  if (!inv.json) {
    console.log(header('test', `${targets.length} classes${jobs > 1 && targets.length > 1 ? `, ${Math.min(jobs, targets.length)} workers` : ''}`));
    if (session.seedFiles) console.error(pc.dim(` seed: ${session.orgDataCount} records from ${session.seedFiles} files`));
    for (const w of session.warnings) console.error(` ${pc.yellow(w)}`);
  }
  const results = await runTargets(opts, targets, jobs, (r: ClassResult) => {
    // Under --covering the compile errors are printed after the run, each once.
    if (inv.json || (covering && r.status === 'compile-error')) return;
    console.log(classLine(r));
    if (inv.verbose) for (const l of methodLines(r)) console.log(l);
  }, session, pool);
  if (base) keepTimes(base, results);
  results.sort((a, b) => a.className.localeCompare(b.className));
  const elapsed = performance.now() - start;
  const summary = summarize(results);
  const census = inv.has('--census') ? censusReport(results) : undefined;
  const coverage = request && runCoverage(inv, session.project, { asked: all ? 'all' : covering ? 'covering' : 'tests', named: covering?.selected, classes: results });
  if (inv.json) {
    const classes = results.map(({ coverage: _hits, ...r }) => r);
    console.log(JSON.stringify({ summary: { ...summary, ms: Math.round(elapsed) }, ...(covering ? { covering: { units: covering.units, uncovered: covering.uncovered } } : {}), ...(census ? { census } : {}), ...(coverage ? { coverage: coverage.report } : {}), classes }, null, 2));
  } else {
    if (covering) for (const l of compileErrorLines(results)) console.log(l);
    const shown = covering ? { ...summary, gaps: summary.gaps.filter((g) => !g.feature.startsWith('compile error: ')) } : summary;
    console.log(summaryBlock(shown, elapsed) +(census ? `\n\n${censusText(census)}` : ''));
    if (coverage) console.log(`\n${coverageBlock(inv, session.project, coverage)}`);
    if (covering) console.log(`\n${coveringNote(covering)}`);
  }
  const reached = !coverage || endCoverage(inv, request!, coverage);
  const written = !junit || junit.write(results);
  const hint = inv.json ? undefined : accessHint(results.flatMap((r) => r.methods.map((m) => m.message)));
  if (hint) console.error(hint);
  if (!inv.json) for (const w of new Set(results.flatMap((r) => r.warnings ?? []))) console.error(` ${pc.yellow(w)}`);
  const green = results.length > 0 && results.every((r) => leavesGreen(r, inv.has('--allow-gaps')));
  process.exitCode = green && reached && written ? 0 : 1;
}
