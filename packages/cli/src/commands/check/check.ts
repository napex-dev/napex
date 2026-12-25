// `napex check`: the compile errors and missing metadata of the project around the working folder, and with --fetch-missing the retrieval of what is missing.

import pc from 'picocolors';
import { checkProject, sfRetriever, type CheckReport, type CheckRequest } from '@napex/project/check';
import { header, sym } from '../../format.ts';
import { CliError, type Invocation } from '../../invocation.ts';

function checkRequest(inv: Invocation): CheckRequest {
  if (inv.args.length) throw new CliError(`check takes no arguments, got ${inv.args[0]}. The folder --fetch-missing fills is --fetch-missing=<folder>`);
  const idle = !inv.has('--fetch-missing') && ['--recursive', '--target-org'].find((flag) => inv.has(flag));
  if (idle) throw new CliError(`${idle} goes with --fetch-missing`);
  return {
    folder: inv.cwd,
    flags: inv.flags,
    packageXml: inv.value('--package-xml'),
    ...(inv.has('--fetch-missing') && { fetch: { into: inv.value('--fetch-missing'), recursive: inv.has('--recursive'), retriever: sfRetriever(inv.value('--target-org')) } }),
  };
}

function checkText({ files, problems, missing, hints, written = [], merged = [], skipped = [], packageXml }: CheckReport, { verbose, references }: { verbose: boolean; references: boolean }): string[] {
  const out = [header('check', `${files} files`)];
  for (const w of written) out.push(` ${sym.pass} wrote ${w}`);
  for (const w of merged) out.push(` ${sym.pass} merged labels into ${w}`);
  for (const w of skipped) out.push(pc.dim(` - kept ${w} (exists, retrieved copy not written)`));
  for (const p of problems.slice(0, verbose ? undefined : 20)) out.push(` ${sym.fail} ${p.loc.file}:${p.loc.line}:${p.loc.col}  ${p.message}`);
  if (!verbose && problems.length > 20) out.push(pc.dim(`   ... ${problems.length - 20} more (--verbose)`));
  for (const m of missing) {
    out.push(` ${sym.todo} missing ${m.kind} ${m.name}`);
    if (references) for (const f of m.files) out.push(pc.dim(`     ${f}`));
  }
  for (const h of hints) {
    out.push(pc.dim(` - hint: ${h.message}`));
    if (references) for (const f of h.files) out.push(pc.dim(`     ${f}`));
  }
  if (packageXml) out.push(pc.dim(` ${packageXml.action === 'written' ? 'wrote' : 'removed the stale'} ${packageXml.file}`));
  return out;
}

const checkExit = ({ problems, missing }: Pick<CheckReport, 'problems' | 'missing'>): number => (missing.length ? 3 : problems.length ? 1 : 0);

export async function checkCommand(inv: Invocation): Promise<void> {
  const start = performance.now();
  const request = checkRequest(inv);
  const report = await checkProject(request).catch((err: Error) => {
    throw new CliError(err.message);
  });
  if (inv.json) console.log(JSON.stringify(report, null, 2));
  else {
    for (const n of report.warnings) console.error(pc.dim(` ${n}`));
    for (const line of checkText(report, { verbose: inv.verbose, references: inv.has('--references') })) console.log(line);
    const { problems, missing } = report;
    const verdict = [problems.length ? pc.red(`${problems.length} problems`) : '', missing.length ? pc.yellow(`${missing.length} missing`) : ''].filter(Boolean).join(', ');
    console.log(`\n ${verdict || pc.green('no problems')}  ${pc.dim(`${Math.round(performance.now() - start)} ms`)}`);
  }
  process.exitCode = checkExit(report);
}
