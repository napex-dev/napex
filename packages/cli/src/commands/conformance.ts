// `napex conformance check`, `record` and `ask`: the recorded cases against the local runtime, recording them in a scratch org, and asking the org questions no case holds yet.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ora, { type Ora } from 'ora';
import pc from 'picocolors';
import { ask, CASES_DIR, cacheCaseParses, casesMatching, casesToRecord, checkCases, filled, isKnownGap, keep, knownGaps, newCase, questionsIn, recordingRun, slotsIn, type Asked, type Case, type CaseResult, type Outcome, type RecordingEvent } from '@napex/conformance';
import { inFullRunTurn } from '@napex/project';
import { header, knownGapLine, outcomeLine, shownBlock, summary, sym } from '../format.ts';
import { CliError, need, type Invocation } from '../invocation.ts';

export async function conformanceCheckCommand(inv: Invocation): Promise<void> {
  if (inv.args[0]) await reportCheck(inv);
  else await inFullRunTurn(() => reportCheck(inv));
}

async function reportCheck(inv: Invocation): Promise<void> {
  const start = performance.now();
  cacheCaseParses();
  const cases = casesOf(() => casesMatching(inv.args));
  const outcomes = await checkCases(cases);
  const elapsed = performance.now() - start;
  const count = (s: Outcome['status']) => outcomes.filter((o) => o.status === s).length;
  if (inv.json) {
    const counts = { pass: count('pass'), fail: count('fail'), notImplemented: count('not-implemented'), unrecorded: count('unrecorded') };
    console.log(JSON.stringify({ summary: counts, passed: outcomes.filter((o) => o.status === 'pass').map((o) => o.id), failures: outcomes.filter((o) => o.status !== 'pass') }, null, 2));
  } else {
    console.log(header('conformance', `${cases.length} cases`));
    const listed = knownGaps();
    const known = outcomes.filter((o) => isKnownGap(o, listed));
    for (const o of outcomes) {
      if (!inv.verbose && known.includes(o)) {
        console.log(knownGapLine(o));
        continue;
      }
      console.log(outcomeLine(o));
      if (inv.verbose || o.status === 'fail') console.log(shownBlock(o.shown, '     '));
    }
    console.log(summary(outcomes, elapsed));
    if (known.length) console.log(` ${known.length} of them known gaps${inv.verbose ? '' : ', which --verbose shows in full'}`);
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

const STDIN = 0;

const indented = (text: string): string => text.replaceAll('\n', '\n      ');

function askedBlock({ question, org, napex, agrees }: Asked): string {
  return [` ${agrees ? sym.pass : sym.fail} ${indented(question)}`, `    → ${indented(org)}`, ...(agrees ? [] : [pc.red(`    napex: ${indented(napex)}`)])].join('\n');
}

export async function conformanceAskCommand(inv: Invocation): Promise<void> {
  need(inv.args[0]);
  const start = performance.now();
  const [setup, targetOrg, keepAs] = [inv.value('--setup'), inv.value('--target-org'), inv.value('--keep')];
  const [area, slug] = keepAs?.split('/') ?? [];
  if (keepAs && !slug) throw new CliError(`--keep takes <area>/<slug>, not ${keepAs}`);
  const questions = casesOf(() => filled(inv.args.flatMap((a) => (a === '-' ? questionsIn(readFileSync(STDIN, 'utf8')) : [a])), slotsIn(inv.values('--with'))));
  if (!questions.length) throw new CliError('no question to ask');
  cacheCaseParses();
  const asked = await ask({ questions, setup, targetOrg, lock: { onWait: () => console.error(` ${sym.none} waiting for a free org`) } }).catch((err: Error) => {
    throw new CliError(err.message, 1);
  });
  if (inv.json) console.log(JSON.stringify(asked, null, 2));
  else {
    for (const a of asked) console.log(askedBlock(a));
    const differ = asked.filter((a) => !a.agrees).length;
    console.log(`\n ${asked.length} questions · ${asked.length - differ} agree · ${differ ? pc.red(`${differ} differ`) : '0 differ'}  ${((performance.now() - start) / 1000).toFixed(1)} s`);
  }
  if (!area || !slug) return;
  const { kept, left } = casesOf(() => keep(asked, area, slug, setup));
  if (left.length) console.log(` not kept, since each needs a case of its own: ${left.join(' · ')}`);
  if (kept.length) await recordCases(casesMatching(kept), false, targetOrg);
}

export async function conformanceRecordCommand(inv: Invocation): Promise<void> {
  const compare = inv.has('--compare');
  await recordCases(casesOf(() => casesToRecord(inv.args, compare)), compare, inv.value('--target-org'));
}

async function recordCases(cases: Case[], compare: boolean, targetOrg: string | undefined): Promise<void> {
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
  return (e) => {
    if (e.event === 'orgs') {
      guard.succeed(`${e.orgs.join(', ')}: scratch org${e.orgs.length > 1 ? 's' : ''}`);
      for (const line of e.leftOut) console.log(` ${sym.none} ${line}`);
    } else if (e.event === 'waiting') {
      console.log(` ${sym.none} waiting for another recording run in ${targetOrg ?? 'every org of the pool'}${e.holder ? ` (process ${e.holder.pid} in ${e.holder.cwd})` : ''}`);
    } else if (e.event === 'turn') {
      if (!targetOrg) console.log(` ${sym.arrow} recording in ${e.org}`);
    } else if (e.event === 'note') console.log(` ${sym.none} ${e.line}`);
    else if (e.event === 'result') printResult(e.result);
    else printTotals(e.orgs.join(', '), e.results);
  };
}

function printResult(r: CaseResult): void {
  if (r.status === 'same') return;
  if (r.status === 'differs') {
    console.log(` ${sym.arrow} ${r.id}  ${pc.red('the org differs from the recording')}`);
    for (const d of r.diff) console.log(`     ${pc.red(d)}`);
  } else if (r.status !== 'recorded') console.log(` ${sym.fail} ${r.id}  ${r.message}`);
  else {
    const verdict = r.local.status === 'pass' ? pc.green('local matches') : r.local.status === 'fail' ? pc.red('local differs') : pc.yellow('local not implemented');
    console.log(` ${sym.arrow} ${r.id}  ${verdict}`);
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
