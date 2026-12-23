// The coverage of a test case (`// coverage` in its header): the lines the org counted and covered per class and trigger, recorded beside the case and compared with a run's (docs/explanation/design/coverage.md).

import { writeFileSync } from 'node:fs';
import { basename, dirname, extname } from 'node:path';
import { classFiles, triggerFiles, type Case } from './index.ts';
import type { ScratchOrg } from './scratch-org.ts';

/** One class or trigger: the lines that count, split by whether a test method of the case ran them. */
export interface UnitCoverage {
  name: string;
  kind: 'class' | 'trigger';
  covered: number[];
  uncovered: number[];
}

/** What the org counted for a test class, stored beside it as <name>.coverage.json. */
export interface CoverageRecording {
  apiVersion: string;
  units: UnitCoverage[];
}

/** A row of the Tooling API's ApexCodeCoverage: what one test method did to one class or trigger. */
interface CoverageRow {
  ApexClassOrTrigger: { Name: string };
  Coverage: { coveredLines: number[]; uncoveredLines: number[] };
}

export const coveragePath = (c: Case): string => c.path.replace(/\.cls$/, '.coverage.json');

const ascending = (lines: Iterable<number>): number[] => [...new Set(lines)].sort((a, b) => a - b);

/** The classes and triggers that are the case's own: what its folder and its suite's classes/ hold. */
export const ownFiles = (c: Case): string[] => [...classFiles(dirname(c.path)), ...classFiles(c.classesDir), ...triggerFiles(c.classesDir)];

/**
 * Writes what the org counted when the case's test class last ran. A line is covered when any of its methods ran it.
 * Only the case's own classes and triggers are kept: the org also holds the triggers of other cases.
 */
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
  const recording = { apiVersion: org.apiVersion, units: units.sort((a, b) => a.name.localeCompare(b.name)) };
  // A list of line numbers takes one line of the file.
  const json = JSON.stringify(recording, null, 2).replace(/\[[\d,\s]*\]/g, (list) => `[${list.match(/\d+/g)?.join(', ') ?? ''}]`);
  writeFileSync(coveragePath(c), `${json}\n`);
  return recording;
}

/** How a run's coverage differs from the recorded one, unit by unit. A unit the run covered no line of may be left out. */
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
