// `napex run <script.apex>`: an anonymous Apex script on the project.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assembleRun, runScript } from '@napex/project';
import { runReport } from '../format.ts';
import { CliError, need, type Invocation } from '../invocation.ts';
import { limitMode } from './limitmode.ts';
import { loadSeed, openOrFail, warningsOf } from './support.ts';

function scriptOf(path: string, named: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch (err) {
    throw new CliError(`cannot read the script ${named}: ${(err as Error).message}`);
  }
}

export function runCommand(inv: Invocation): void {
  const file = need(inv.args[0]);
  const start = performance.now();
  const source = scriptOf(resolve(inv.cwd, file), file);
  const project = openOrFail(inv);
  const seed = loadSeed(inv, project);
  if (!seed) return;
  const warnings = warningsOf(inv);
  const assembled = assembleRun(project, { seed, trace: inv.has('--trace'), heap: limitMode(inv, '--heap') });
  const result = runScript(assembled, source, file, warnings.warn);
  if (inv.json) console.log(JSON.stringify(result, null, 2));
  else console.log(runReport(file, result, performance.now() - start));
  warnings.print();
  process.exitCode = result.compiled && !result.exception && !result.notImplemented ? 0 : 1;
}
