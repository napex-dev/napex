// The numbers of the conformance cases (`cases/<area>/NNN-name.apex`): the next free one, and the checks that keep them unique and the references to them real.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const NUMBERED = /^(\d{3})-(?!.*\.(?:expected|coverage)\.json$)/;
const CITED = /\bcases? ([a-z]+)\/(\d{3})(?:-(\d{3}))?\b/g;
const SOURCE_FOLDERS = ['packages', 'docs'];

export const areaDirs = (casesDir: string): string[] => readdirSync(casesDir).filter((n) => statSync(join(casesDir, n)).isDirectory());

function numbersIn(casesDir: string, area: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const name of readdirSync(join(casesDir, area))) {
    const prefix = NUMBERED.exec(name)?.[1];
    if (prefix) found.set(prefix, [...(found.get(prefix) ?? []), `${area}/${name}`]);
  }
  return found;
}

export function nextNumber(casesDir: string, area: string): string {
  const highest = Math.max(0, ...[...numbersIn(casesDir, area).keys()].map(Number));
  return String(highest + 1).padStart(3, '0');
}

function duplicates(casesDir: string): string[] {
  return areaDirs(casesDir).flatMap((area) =>
    [...numbersIn(casesDir, area)].filter(([, files]) => files.length > 1).map(([n, files]) => `${area}/${n} is the number of two cases: ${files.join(' and ')}. Renumber the later one with \`napex conformance new\`'s next free number.`),
  );
}

const hasCase = (casesDir: string, area: string, n: string): boolean => existsSync(join(casesDir, area)) && numbersIn(casesDir, area).has(n);

function sourceFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((e) => {
    const p = join(root, e.name);
    if (e.isDirectory()) return ['node_modules', '.git', 'cases', 'bench'].includes(e.name) ? [] : sourceFiles(p);
    return /\.(ts|mjs|md)$/.test(e.name) ? [p] : [];
  });
}

function missingGaps(casesDir: string, gaps: string[]): string[] {
  return gaps.filter((g) => !existsSync(join(casesDir, g))).map((g) => `known-gaps.json lists ${g}, which is not a case file.`);
}

function danglingCitations(casesDir: string, repoRoot: string): string[] {
  const out: string[] = [];
  for (const folder of SOURCE_FOLDERS) {
    if (!existsSync(join(repoRoot, folder))) continue;
    for (const file of sourceFiles(join(repoRoot, folder))) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(CITED)) {
        const [, area, from, to] = m as unknown as [string, string, string, string | undefined];
        for (const n of [from, ...(to ? [to] : [])]) {
          if (!hasCase(casesDir, area, n)) out.push(`${relative(repoRoot, file)} cites case ${area}/${n}, which no case has.`);
        }
      }
    }
  }
  return out;
}

export function numberingProblems(casesDir: string, repoRoot: string): string[] {
  const gaps = Object.keys(JSON.parse(readFileSync(join(casesDir, '..', 'known-gaps.json'), 'utf8')) as object);
  return [...duplicates(casesDir), ...missingGaps(casesDir, gaps), ...danglingCitations(casesDir, repoRoot)];
}
