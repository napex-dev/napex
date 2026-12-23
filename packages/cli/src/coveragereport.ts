// The coverage report of `napex test --coverage` (docs/explanation/design/coverage.md): the hits of every test class added up over the lines that count, limited to what was asked.

import { shownPath } from './shownpath.ts';

export type UnitKind = 'class' | 'trigger';

/** A class or trigger that is not a test, and the source lines of it that count. */
export interface CoverageUnit {
  name: string;
  kind: UnitKind;
  /** Spelled as the hits spell it. */
  file: string;
  lines: readonly number[];
}

/** What the run was asked for: `--all`, the classes and triggers `--covering` named, or tests chosen by name. */
export type Asked = { kind: 'all' } | { kind: 'covering'; units: readonly string[] } | { kind: 'tests' };

export interface CoverageInput {
  /** The project's folder: files are reported from here. */
  root: string;
  /** Every class and trigger that could be reported, run or not. */
  units: readonly CoverageUnit[];
  /** For each test class run, the lines it hit in each file. */
  hits: readonly Readonly<Record<string, readonly number[]>>[];
  asked: Asked;
  /** Methods that stopped at a Gap. */
  stoppedAtGap: number;
  /** Test classes that crashed or did not compile. */
  crashedOrNotCompiled: number;
}

export interface CoverageTotal {
  percent: number;
  covered: number;
  lines: number;
}

export interface UnitCoverage extends CoverageTotal {
  name: string;
  kind: UnitKind;
  file: string;
  uncovered: number[];
}

/** What `--json` holds. */
export interface CoverageReport {
  /** Only with --all and --covering: a run of chosen tests has no meaningful total. */
  total?: CoverageTotal;
  /** Methods that stopped at a Gap: the lines after it count as uncovered. */
  stoppedAtGap: number;
  /** Test classes that crashed or did not compile: what they would have run counts as uncovered. */
  crashedOrNotCompiled: number;
  units: UnitCoverage[];
}

export interface Coverage {
  report: CoverageReport;
  asked: Asked['kind'];
  /** For each file of the report, each line that counts, in order, with the number of test classes that ran it. */
  counts: ReadonlyMap<string, ReadonlyMap<number, number>>;
}

/** Rounded down to one decimal, so 100 means every line. */
const percentOf = (covered: number, lines: number): number => (lines ? Math.floor((covered * 1000) / lines) / 10 : 100);

export function coverageReport({ root, units, hits, asked, stoppedAtGap, crashedOrNotCompiled }: CoverageInput): Coverage {
  const named = asked.kind === 'covering' ? new Set(asked.units.map((n) => n.toLowerCase())) : undefined;
  const counts = new Map<string, Map<number, number>>();
  const found: UnitCoverage[] = [];
  for (const u of units) {
    if (!u.lines.length || (named && !named.has(u.name.toLowerCase()))) continue;
    const count = new Map([...u.lines].sort((a, b) => a - b).map((line) => [line, 0]));
    for (const run of hits) {
      for (const line of new Set(run[u.file])) {
        const n = count.get(line);
        if (n !== undefined) count.set(line, n + 1);
      }
    }
    const uncovered = [...count].filter(([, n]) => !n).map(([line]) => line);
    const covered = count.size - uncovered.length;
    if (asked.kind === 'tests' && !covered) continue;
    const file = shownPath(root, u.file);
    counts.set(file, count);
    found.push({ name: u.name, kind: u.kind, file, percent: percentOf(covered, count.size), covered, lines: count.size, uncovered });
  }
  found.sort((a, b) => b.uncovered.length - a.uncovered.length || a.name.localeCompare(b.name) || a.file.localeCompare(b.file));
  const covered = found.reduce((n, u) => n + u.covered, 0);
  const lines = found.reduce((n, u) => n + u.lines, 0);
  const total = asked.kind === 'tests' ? {} : { total: { percent: percentOf(covered, lines), covered, lines } };
  return { report: { ...total, stoppedAtGap, crashedOrNotCompiled, units: found }, asked: asked.kind, counts };
}
