// `napex check`: the compile errors and missing metadata of the project around the working folder, and with --fetch-missing the retrieval of what is missing.

import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pc from 'picocolors';
import { header, sym } from '../format.ts';
import { openAndCheck, packageXml, type MissingItem } from '../check.ts';
import { defaultPackageDir, fetchMissing, sfRetriever, type Retriever } from '../fetch.ts';
import { CliError, type Invocation } from '../invocation.ts';

/**
 * Writes only what --package-xml and --fetch-missing name. `retriever` is where --fetch-missing gets metadata from: the
 * `--target-org` org (or the default one) unless a test gives its own.
 */
export async function checkCommand(inv: Invocation, retriever?: Retriever): Promise<void> {
  const start = performance.now();
  if (inv.args.length) throw new CliError(`check takes no arguments, got ${inv.args[0]}. The folder --fetch-missing fills is --fetch-missing=<folder>`);
  let opened;
  try {
    opened = openAndCheck(inv.cwd, inv.flags);
  } catch (err) {
    throw new CliError((err as Error).message);
  }
  let { project, result } = opened;
  const written: string[] = [];
  const merged: string[] = [];
  const skipped: string[] = [];
  const fetching = inv.has('--fetch-missing');
  if (fetching && result.missing.length) {
    const named = inv.value('--fetch-missing');
    const into = named ? resolve(inv.cwd, named) : defaultPackageDir(project.base);
    try {
      const fetched = await fetchMissing({ folder: inv.cwd, flags: inv.flags, into, recursive: inv.has('--recursive'), retriever: retriever ?? sfRetriever(inv.value('--target-org')) });
      result = fetched.check;
      project = fetched.project;
      written.push(...fetched.written);
      merged.push(...fetched.merged);
      skipped.push(...fetched.skipped);
    } catch (err) {
      throw new CliError((err as Error).message);
    }
  }
  const { files, problems, missing, hints } = result;
  const manifest = writeManifest(inv.cwd, inv.value('--package-xml'), missing, project.apiVersion);
  if (inv.json) console.log(JSON.stringify({ files, problems, missing, hints, ...(fetching ? { written, merged, skipped } : {}), ...(manifest && { packageXml: manifest }) }, null, 2));
  else {
    for (const n of project.notes) console.error(pc.dim(` ${n}`));
    console.log(header('check', `${files} files`));
    for (const w of written) console.log(` ${sym.pass} wrote ${w}`);
    for (const w of merged) console.log(` ${sym.pass} merged labels into ${w}`);
    for (const w of skipped) console.log(pc.dim(` - kept ${w} (exists, retrieved copy not written)`));
    for (const p of problems.slice(0, inv.verbose ? undefined : 20)) console.log(` ${sym.fail} ${p.loc.file}:${p.loc.line}:${p.loc.col}  ${p.message}`);
    if (!inv.verbose && problems.length > 20) console.log(pc.dim(`   ... ${problems.length - 20} more (--verbose)`));
    for (const m of missing) {
      console.log(` ${sym.todo} missing ${m.kind} ${m.name}`);
      if (inv.has('--references')) for (const f of m.files) console.log(pc.dim(`     ${f}`));
    }
    for (const h of hints) {
      console.log(pc.dim(` - hint: ${h.message}`));
      if (inv.has('--references')) for (const f of h.files) console.log(pc.dim(`     ${f}`));
    }
    if (manifest) console.log(pc.dim(` ${manifest.action === 'written' ? 'wrote' : 'removed the stale'} ${manifest.file}`));
    const verdict = [problems.length ? pc.red(`${problems.length} problems`) : '', missing.length ? pc.yellow(`${missing.length} missing`) : ''].filter(Boolean).join(', ');
    console.log(`\n ${verdict || pc.green('no problems')}  ${pc.dim(`${Math.round(performance.now() - start)} ms`)}`);
  }
  process.exitCode = missing.length ? 3 : problems.length ? 1 : 0;
}

/**
 * The manifest `--package-xml` names always says what this run found: written when something is missing, and removed when a
 * file of an earlier run is still there and nothing is missing now, so a script that retrieves from it never retrieves stale names.
 */
function writeManifest(cwd: string, named: string | undefined, missing: MissingItem[], apiVersion: string): { file: string; action: 'written' | 'removed' } | undefined {
  if (!named) return undefined;
  const file = resolve(cwd, named);
  if (missing.length) {
    writeFileSync(file, packageXml(missing, apiVersion));
    return { file: named, action: 'written' };
  }
  if (!existsSync(file)) return undefined;
  rmSync(file);
  return { file: named, action: 'removed' };
}
