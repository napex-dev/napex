// How long each test class took last time, kept in the project's cache folder: a run on several workers starts the slowest classes first, so none is left running alone at the end.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { testTimesFile } from '@napex/project';
import type { ClassResult } from './testrun.ts';

function readTimes(base: string): Record<string, number> {
  try {
    return JSON.parse(readFileSync(testTimesFile(base), 'utf8')) as Record<string, number>;
  } catch {
    // No file yet, or a damaged one: no order to prefer.
    return {};
  }
}

/** The targets, slowest first by their last run; one never timed comes before all, as it may be the slowest. */
export function slowestFirst(base: string, targets: string[]): string[] {
  const times = readTimes(base);
  return targets.map((t, i) => ({ t, i, ms: times[t] ?? Infinity })).sort((a, b) => b.ms - a.ms || a.i - b.i).map((x) => x.t);
}

/** Keeps the times of this run beside those of classes it did not run. A folder that cannot be written keeps none. */
export function keepTimes(base: string, results: ClassResult[]): void {
  const times = readTimes(base);
  for (const r of results) if (r.status !== 'crash') times[r.target] = r.ms;
  try {
    mkdirSync(dirname(testTimesFile(base)), { recursive: true });
    writeFileSync(testTimesFile(base), JSON.stringify(times));
  } catch {
    // Unwritable cache folder: the next run starts in the order given.
  }
}
