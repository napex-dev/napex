// How long each test class took last time, kept in the project's cache folder: a run on several workers starts the slowest classes first, so none is left running alone at the end.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { testTimesFile } from '../open/index.ts';
import type { ClassResult } from './results.ts';

function readTimes(base: string): Record<string, number> {
  try {
    return JSON.parse(readFileSync(testTimesFile(base), 'utf8')) as Record<string, number>;
  } catch {
    return {};
  }
}

const MS_FOR_A_WORKER = 1350;

export function workersWorthwhile(base: string, targets: string[] | 'all', most: number): number {
  const times = readTimes(base);
  const expected = (targets === 'all' ? Object.values(times) : targets.map((t) => times[t] ?? Infinity)).reduce((sum, ms) => sum + ms, 0);
  return expected ? Math.max(1, Math.min(most, Math.ceil(expected / MS_FOR_A_WORKER))) : most;
}

export const expectedTimes = (base: string, targets: string[]): (number | undefined)[] => {
  const times = readTimes(base);
  return targets.map((t) => times[t]);
};

export function slowestFirst(base: string, targets: string[]): string[] {
  const times = readTimes(base);
  return targets.map((t, i) => ({ t, i, ms: times[t] ?? Infinity })).sort((a, b) => b.ms - a.ms || a.i - b.i).map((x) => x.t);
}

export function keepTimes(base: string, results: ClassResult[]): void {
  const times = readTimes(base);
  for (const r of results) if (r.status !== 'crash') times[r.target] = r.ms;
  try {
    mkdirSync(dirname(testTimesFile(base)), { recursive: true });
    writeFileSync(testTimesFile(base), JSON.stringify(times));
  } catch {
  }
}
