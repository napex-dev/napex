// `napex run <script.apex>`: an anonymous Apex script on the project.

import { readFileSync } from 'node:fs';
import { assembleRun } from '@napex/project';
import { ApexSyntaxError, type Runtime } from '@napex/runtime';
import { runReport } from '../format.ts';
import { need, type Invocation } from '../invocation.ts';
import { loadSeed, openOrFail, warningsOf } from './support.ts';

export function runCommand(inv: Invocation): void {
  const file = need(inv.args[0]);
  const start = performance.now();
  const source = readFileSync(file, 'utf8');
  const project = openOrFail(inv);
  const seed = loadSeed(inv, project);
  if (!seed) return;
  const warnings = warningsOf(inv);
  const assembled = assembleRun(project, { seed });
  let runtime: Runtime;
  try {
    runtime = assembled.forScript(source, warnings.warn);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    const result = { compiled: false, compileProblem: err.message, debug: [], exception: null, notImplemented: null };
    if (inv.json) console.log(JSON.stringify(result, null, 2));
    else console.log(runReport(file, result, performance.now() - start));
    process.exitCode = 1;
    return;
  }
  const result = runtime.runAnonymous(source, file);
  if (inv.json) console.log(JSON.stringify(result, null, 2));
  else console.log(runReport(file, result, performance.now() - start));
  warnings.print();
  process.exitCode = result.compiled && !result.exception && !result.notImplemented ? 0 : 1;
}
