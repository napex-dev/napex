// `napex package add` and `napex fake`: a managed package's signatures from an org into a file, and an Apex fake of one of its classes (docs/explanation/design/project.md).

import ora from 'ora';
import pc from 'picocolors';
import { pullSignatures } from '@napex/managed';
import { sym } from '../format.ts';
import { CliError, need, type Invocation } from '../invocation.ts';
import { writeFake, writeSignatures } from '../packages.ts';
import { shownPath } from '../shownpath.ts';

/**
 * Reads a managed package's signatures from an org where it is installed and writes them to a file, which
 * `--package <file>` loads as stubs (docs/explanation/design/project.md). Run again after the package is upgraded.
 */
export async function packageAddCommand(inv: Invocation): Promise<void> {
  const namespace = need(inv.args[0]);
  const org = need(inv.value('--target-org'));
  const output = need(inv.value('--output'));
  const spinner = ora({ text: `reading ${namespace} signatures from ${org}`, indent: 1 }).start();
  try {
    const { sigs, file } = await writeSignatures(pullSignatures, org, namespace, output);
    spinner.succeed(`${sigs.namespace}: ${sigs.classes.length} global classes → ${shownPath('.', file)}`);
    console.log(`   Load it with ${pc.bold(`--package ${output}`)}, usually in .napexrc. Every ${sigs.namespace} method now returns null.`);
    console.log(`   To control a class: ${pc.bold(`napex fake ${sigs.namespace}.<Class> [method,method...] --package ${output} --fakes <dir>`)}`);
  } catch (err) {
    spinner.fail((err as Error).message);
    throw new CliError('', 1); // the spinner said why
  }
}

/** Writes an Apex fake for a package class, with the package's exact signatures, into the fakes folder of the project flags. */
export function fakeCommand(inv: Invocation): void {
  const target = need(inv.args[0]);
  need(target.includes('.') ? target : undefined);
  const methods = inv.args[1]?.split(',').map((m) => m.trim()).filter(Boolean);
  if (!inv.flags.fakes) {
    throw new CliError(`no --fakes folder. Name one on the command line or in .napexrc, with the package's signatures in --package.`, 1);
  }
  try {
    const file = writeFake(inv.flags.packages ?? [], inv.flags.fakes, target, methods, inv.has('--force'));
    console.log(` ${sym.pass} ${shownPath('.', file)}`);
    console.log(`   Edit the methods you need and delete the rest; ${target} methods not in the file return null.`);
  } catch (err) {
    throw new CliError((err as Error).message, 1);
  }
}
