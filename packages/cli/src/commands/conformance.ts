// `napex conformance check` and `napex conformance record`: the recorded cases against the local runtime, and recording them in a scratch org.

import { join } from 'node:path';
import ora, { type Ora } from 'ora';
import pc from 'picocolors';
import { CASES_DIR, cacheCaseParses, casesMatching, casesToRecord, checkCase, inFullRunTurn, newCase, recordingRun, type CaseResult, type Outcome, type RecordingEvent } from '@napex/conformance';
import { header, outcomeLine, shownBlock, summary, sym } from '../format.ts';
import { CliError, need, type Invocation } from '../invocation.ts';

export async function conformanceCheckCommand(inv: Invocation): Promise<void> {
  if (inv.args[0]) checkCases(inv);
  else await inFullRunTurn(() => checkCases(inv));
}

function checkCases(inv: Invocation): void {
  const start = performance.now();
  cacheCaseParses();
  const cases = casesOf(() => casesMatching(inv.args));
  const outcomes: Outcome[] = cases.map((c) => checkCase(c));
  const elapsed = performance.now() - start;
  const count = (s: Outcome['status']) => outcomes.filter((o) => o.status === s).length;
  if (inv.json) {
    const counts = { pass: count('pass'), fail: count('fail'), notImplemented: count('not-implemented'), unrecorded: count('unrecorded') };
    console.log(JSON.stringify({ summary: counts, passed: outcomes.filter((o) => o.status === 'pass').map((o) => o.id), failures: outcomes.filter((o) => o.status !== 'pass') }, null, 2));
  } else {
    console.log(header('conformance', `${cases.length} cases`));
    for (const o of outcomes) {
      console.log(outcomeLine(o));
      if (inv.verbose || o.status === 'fail') console.log(shownBlock(o.shown, '     '));
    }
    console.log(summary(outcomes, elapsed));
  }
  process.exitCode = outcomes.some((o) => o.status !== 'pass') ? 1 : 0;
}

function casesOf<T>(select: () => T): T {
  try {
    return select();
  } catch (err) {
    throw new CliError((err as Error).message);
  }
}

export function conformanceNewCommand(inv: Invocation): void {
  const [area, slug] = [need(inv.args[0]), need(inv.args[1])];
  console.log(join('packages/conformance/cases', casesOf(() => newCase(CASES_DIR, area, slug))));
}

export async function conformanceRecordCommand(inv: Invocation): Promise<void> {
  const targetOrg = inv.value('--target-org');
  const compare = inv.has('--compare');
  const cases = casesOf(() => casesToRecord(inv.args, compare));
  cacheCaseParses();
  console.log(header('record', `${cases.length} cases ${compare ? 'compared ' : ''}in ${targetOrg ?? 'a free org of the pool'}`));
  const guard = ora({ text: `checking that ${targetOrg ?? 'the pool'} is a scratch org`, indent: 1 }).start();
  try {
    const { results, unrecorded } = await recordingRun({ cases, compare, targetOrg }, printer(guard, targetOrg));
    if (unrecorded.length) console.log(` ${pc.red(`${unrecorded.length} case(s) not recorded, no org of this run can record them: ${unrecorded.join(', ')}`)}`);
    if (unrecorded.length || results.some((r) => r.status === 'differs' || r.status === 'failed')) process.exitCode = 1;
  } catch (err) {
    if (guard.isSpinning) guard.fail((err as Error).message);
    else console.log(` ${pc.red((err as Error).message)}`);
    process.exit(1);
  }
}

function printer(guard: Ora, targetOrg: string | undefined): (event: RecordingEvent) => void {
  let spinner: Ora | undefined;
  return (e) => {
    if (e.event === 'orgs') {
      guard.succeed(`${e.orgs.join(', ')}: scratch org${e.orgs.length > 1 ? 's' : ''}`);
      for (const line of e.leftOut) console.log(` ${sym.none} ${line}`);
    } else if (e.event === 'waiting') {
      console.log(` ${sym.none} waiting for another recording run in ${targetOrg ?? 'every org of the pool'}${e.holder ? ` (process ${e.holder.pid} in ${e.holder.cwd})` : ''}`);
    } else if (e.event === 'turn') {
      if (!targetOrg) console.log(` ${sym.arrow} recording in ${e.org}`);
    } else if (e.event === 'note') console.log(` ${sym.none} ${e.line}`);
    else if (e.event === 'case') spinner = ora({ text: `${pc.dim(`[${e.index + 1}/${e.total}]`)} ${e.id}`, indent: 1 }).start();
    else if (e.event === 'result') printResult(spinner!, e.result);
    else printTotals(e.org, e.results);
  };
}

function printResult(spinner: Ora, r: CaseResult): void {
  if (r.status === 'same') spinner.stop();
  else if (r.status === 'differs') {
    spinner.stopAndPersist({ symbol: sym.arrow, text: `${r.id}  ${pc.red('the org differs from the recording')}` });
    for (const d of r.diff) console.log(`     ${pc.red(d)}`);
  } else if (r.status !== 'recorded') spinner.fail(`${r.id}  ${r.message}`);
  else {
    const verdict = r.local.status === 'pass' ? pc.green('local matches') : r.local.status === 'fail' ? pc.red('local differs') : pc.yellow('local not implemented');
    spinner.stopAndPersist({ symbol: sym.arrow, text: `${r.id}  ${verdict}` });
    console.log(shownBlock(r.shown, '     '));
    if (r.local.status === 'fail') for (const d of r.local.diff) console.log(`     ${pc.red(d)}`);
  }
}

function printTotals(org: string, results: CaseResult[]): void {
  if (results.some((r) => r.status === 'same' || r.status === 'differs')) {
    const not = results.filter((r) => r.status !== 'same').map((r) => r.id);
    console.log(` ${results.length - not.length} of ${results.length} cases give the recording in ${org}${not.length ? `; not: ${not.join(', ')}` : ''}`);
  } else console.log(summary(results.flatMap((r) => (r.status === 'recorded' ? [r.local] : []))));
}
