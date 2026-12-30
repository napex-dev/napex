// `napex gaps [TestClass]`: the unsupported syntax and missing native members in the classes a test class reaches, or in the whole project with its automations and flow steps that are not built.

import pc from 'picocolors';
import { findGaps, type GapReport } from '@napex/project/check';
import { gapReport } from '../../format.ts';
import { CliError, type Invocation } from '../../invocation.ts';

export function gapsCommand(inv: Invocation): void {
  let report: GapReport;
  try {
    report = findGaps({ folder: inv.cwd, flags: inv.flags, root: inv.args[0] });
  } catch (err) {
    throw new CliError((err as Error).message);
  }
  if (inv.json) console.log(JSON.stringify(report, null, 2));
  else {
    for (const n of report.warnings) console.error(pc.dim(` ${n}`));
    console.log(gapReport(report, inv.has('--all')));
  }
  process.exitCode = report.gaps.length || report.missing.length || report.automations.length || report.flows.blocked.length || report.parseErrors.length ? 1 : 0;
}
