// `napex gaps [TestClass]`: the unsupported syntax and missing native members in the classes a test class reaches, or in the whole project.

import { gapReport } from '../format.ts';
import { scanGaps } from '../gapscan.ts';
import type { Invocation } from '../invocation.ts';
import { openOrFail } from './support.ts';

export function gapsCommand(inv: Invocation): void {
  const scan = scanGaps(openOrFail(inv), inv.args[0]);
  if (inv.json) console.log(JSON.stringify({ ...scan, classes: scan.classes.length }, null, 2));
  else console.log(gapReport(scan, inv.has('--all')));
  process.exitCode = scan.gaps.length || scan.missing.length || scan.parseErrors.length ? 1 : 0;
}
