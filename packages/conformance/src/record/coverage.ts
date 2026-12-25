// The coverage of a test case (`// coverage` in its header): the lines the org counted and covered per class and trigger, recorded beside the case and compared with a run's (docs/explanation/design/coverage.md).

import { writeFileSync } from 'node:fs';
import { basename, dirname, extname } from 'node:path';
import { classFiles, triggerFiles, type Case } from '../case.ts';
import type { CoverageRecording, UnitCoverage } from '../recordings.ts';
import type { ScratchOrg } from '../scratch-orgs/scratch-org.ts';

interface CoverageRow {
  ApexClassOrTrigger: { Name: string };
  Coverage: { coveredLines: number[]; uncoveredLines: number[] };
}

export const coveragePath = (c: Case): string => c.expectedPath.replace(/\.expected\.json$/, '.coverage.json');

const ascending = (lines: Iterable<number>): number[] => [...new Set(lines)].sort((a, b) => a - b);

export const ownFiles = (c: Case): string[] => [...classFiles(dirname(c.path)), ...classFiles(c.classesDir), ...triggerFiles(c.classesDir)];

export async function recordCoverage(c: Case, org: ScratchOrg): Promise<CoverageRecording> {
  const soql = `SELECT ApexClassOrTrigger.Name, Coverage FROM ApexCodeCoverage WHERE ApexTestClass.Name = '${basename(c.path, '.cls')}'`;
  const { records } = (await org.rest(`/tooling/query?q=${encodeURIComponent(soql)}`)) as { records: CoverageRow[] };
  const units = ownFiles(c).flatMap((file): UnitCoverage[] => {
    const name = basename(file, extname(file));
    const rows = records.filter((r) => r.ApexClassOrTrigger.Name === name);
    if (!rows.length) return [];
    const covered = ascending(rows.flatMap((r) => r.Coverage.coveredLines));
    const uncovered = ascending(rows.flatMap((r) => r.Coverage.uncoveredLines)).filter((line) => !covered.includes(line));
    return [{ name, kind: file.endsWith('.trigger') ? 'trigger' : 'class', covered, uncovered }];
  });
  return { apiVersion: org.apiVersion, units: units.sort((a, b) => a.name.localeCompare(b.name)) };
}

export function writeCoverage(c: Case, recording: CoverageRecording): void {
  const json = JSON.stringify(recording, null, 2).replace(/\[[\d,\s]*\]/g, (list) => `[${list.match(/\d+/g)?.join(', ') ?? ''}]`);
  writeFileSync(coveragePath(c), `${json}\n`);
}

export function compareCoverage(recorded: UnitCoverage[], run: UnitCoverage[]): string[] {
  const list = (lines: number[]) => lines.join(',') || '(none)';
  const local = new Map(run.map((u) => [u.name, u]));
  const diff: string[] = [];
  for (const e of recorded) {
    const a = local.get(e.name);
    if (!a) {
      if (e.covered.length || e.uncovered.length) diff.push(`${e.name}: expected coverage, got none`);
      continue;
    }
    for (const part of ['covered', 'uncovered'] as const) {
      if (list(e[part]) !== list(a[part])) diff.push(`${e.name} ${part}: expected ${list(e[part])}, got ${list(a[part])}`);
    }
  }
  const known = new Set(recorded.map((u) => u.name));
  for (const a of run) if (!known.has(a.name) && a.covered.length) diff.push(`${a.name}: recorded none, got covered ${list(a.covered)}`);
  return diff;
}
