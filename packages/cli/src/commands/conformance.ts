// `napex conformance check` and `napex conformance record`: the recorded cases against the local runtime, and recording them in a scratch org.

import { dirname, join } from 'node:path';
import ora from 'ora';
import pc from 'picocolors';
import { CASES_DIR, cacheCaseParses, checkCase, newCase, deployClasses, listCases, openScratchOrg, orgIoOf, prepareOrg, recordCase, recordTestCase, type Outcome, type ScratchOrg } from '@napex/conformance';
import { debugBlock, endLine, header, outcomeLine, summary, sym, testBlock } from '../format.ts';
import { need, type Invocation } from '../invocation.ts';
import type { Command } from '../commands.ts';

export const CONFORMANCE_COMMANDS: Command[] = [
  { name: 'conformance check', flags: ['--verbose', '--json'], opensProject: false, run: conformanceCheckCommand, usage: ['napex conformance check [filter] [--verbose] [--json]'] },
  { name: 'conformance new', flags: [], opensProject: false, run: conformanceNewCommand, usage: ['napex conformance new <area> <slug>   writes cases/<area>/NNN-<slug>.apex with the next free number'] },
  { name: 'conformance record', flags: ['--target-org'], opensProject: false, run: conformanceRecordCommand, usage: ['napex conformance record --target-org <scratch-org-alias> [filter...]'] },
];

export function conformanceCheckCommand(inv: Invocation): void {
  const start = performance.now();
  cacheCaseParses();
  const cases = listCases(inv.args[0]);
  const outcomes: Outcome[] = cases.map((c) => checkCase(c));
  const elapsed = performance.now() - start;
  const count = (s: Outcome['status']) => outcomes.filter((o) => o.status === s).length;
  if (inv.json) {
    const counts = { pass: count('pass'), fail: count('fail'), notImplemented: count('not-implemented'), unrecorded: count('unrecorded'), documented: outcomes.filter((o) => o.documented).length };
    console.log(JSON.stringify({ summary: counts, failures: outcomes.filter((o) => o.status !== 'pass').map(({ actual, ...o }) => o) }, null, 2));
  } else {
    console.log(header('conformance', `${cases.length} cases`));
    for (const o of outcomes) {
      console.log(outcomeLine(o));
      if (inv.verbose || o.status === 'fail') console.log(o.tests ? testBlock(o.tests, '     ') : debugBlock(o.actual.debug, '     '));
    }
    console.log(summary(outcomes, elapsed));
  }
  process.exitCode = count('fail') || count('not-implemented') ? 1 : 0;
}

/** `napex conformance new <area> <slug>`: a case stub with the next free number of the area. */
export function conformanceNewCommand(inv: Invocation): void {
  const [area, slug] = [need(inv.args[0]), need(inv.args[1])];
  console.log(join('packages/conformance/cases', newCase(CASES_DIR, area, slug)));
}

export async function conformanceRecordCommand(inv: Invocation): Promise<void> {
  const targetOrg = need(inv.value('--target-org'));
  // Several filters record their cases in one run: one org check, one deploy per folder.
  const cases = inv.args.length ? [...new Map(inv.args.flatMap((f) => listCases(f)).map((c) => [c.id, c])).values()] : listCases();
  cacheCaseParses();
  console.log(header('record', `${cases.length} cases in ${targetOrg}`));

  const guard = ora({ text: `checking that ${targetOrg} is a scratch org`, indent: 1 }).start();
  let org: ScratchOrg;
  try {
    org = await openScratchOrg(targetOrg);
    guard.succeed(`${targetOrg} is a scratch org`);
  } catch (err) {
    guard.fail((err as Error).message);
    process.exit(1);
  }

  // A test case's own folder holds test classes: deploy it as well.
  for (const dir of new Set(cases.flatMap((c) => [...(c.classesDir ? [c.classesDir] : []), ...(c.kind === 'test' ? [dirname(c.path)] : [])]))) {
    const deploy = ora({ text: `deploying ${dir}`, indent: 1 }).start();
    try {
      const done = await deployClasses(dir, org);
      deploy.succeed(done === 'deployed' ? `deployed ${dir}` : `already in the org: ${dir}`);
    } catch (err) {
      deploy.fail((err as Error).message);
      process.exit(1);
    }
  }

  const outcomes: Outcome[] = [];
  let prepared = '';
  for (const [i, c] of cases.entries()) {
    const spinner = ora({ text: `${pc.dim(`[${i + 1}/${cases.length}]`)} ${c.id}`, indent: 1 }).start();
    try {
      // The org must fit the case's variant (and its switches) before it records: a mismatch refuses.
      const fit = JSON.stringify([c.variant, c.switched]);
      if (fit !== prepared) {
        await prepareOrg(c, targetOrg, orgIoOf(org));
        prepared = fit;
      }
      const rec = c.kind === 'test' ? await recordTestCase(c, org) : await recordCase(c, org);
      const local = checkCase(c);
      outcomes.push(local);
      const verdict = local.status === 'pass' ? pc.green('local matches') : local.status === 'fail' ? pc.red('local differs') : pc.yellow('local not implemented');
      spinner.stopAndPersist({ symbol: sym.arrow, text: `${c.id}  ${verdict}` });
      if ('methods' in rec) console.log(testBlock(rec.methods, '     '));
      else {
        console.log(debugBlock(rec.debug, '     '));
        console.log(endLine(rec, '    '));
      }
      if (local.status === 'fail') for (const d of local.diff) console.log(`     ${pc.red(d)}`);
    } catch (err) {
      spinner.fail(`${c.id}  ${(err as Error).message}`);
    }
  }
  console.log(summary(outcomes));
}
