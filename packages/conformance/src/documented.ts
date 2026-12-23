// The documented outcome of a case: what Salesforce's documentation says the script does, with the page that says it, for a case no org has recorded (docs/explanation/design/principles.md).

import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Case, Recording } from './index.ts';

/** Where the documentation says it. `napex docs` prints the guide, the version and the page. */
export interface DocsSource {
  /** The guide's title: `Apex Reference Guide`. */
  guide: string;
  /** The release: `68.0`. */
  version: string;
  /** The page of the PDF file. */
  page: number;
  /** The sentence that settles the outcome. */
  quote: string;
}

/** Stored next to a case as <name>.documented.json: a recording's shape, written by hand, with its source. */
export interface DocumentedOutcome extends Recording {
  source: DocsSource;
}

const RECORDING = /\.expected\.json$/;

/** Null for a path that is not named as a recording is, so the result is never the recording itself. */
const documentedPath = (expectedPath: string): string | null => (RECORDING.test(expectedPath) ? expectedPath.replace(RECORDING, '.documented.json') : null);

/** The file a case is checked against: its recording, else its documented outcome. Null when it has neither. */
export function outcomeFile(c: Pick<Case, 'expectedPath'>): { path: string; documented: boolean } | null {
  if (existsSync(c.expectedPath)) return { path: c.expectedPath, documented: false };
  const path = documentedPath(c.expectedPath);
  return path && existsSync(path) ? { path, documented: true } : null;
}

/** A recording takes the place of the case's documented outcome. */
export function dropDocumented(c: Pick<Case, 'expectedPath'>): void {
  const path = documentedPath(c.expectedPath);
  if (path && existsSync(c.expectedPath)) rmSync(path, { force: true });
}

/** Every documented outcome that has no script, names no source, or stands beside a recording. */
export function documentedProblems(casesDir: string): string[] {
  const files = readdirSync(casesDir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.documented.json'));
  return files.flatMap((f) => {
    const path = join(casesDir, f);
    const name = relative(casesDir, path);
    const out: string[] = [];
    if (!existsSync(path.replace(/\.documented\.json$/, '.apex'))) out.push(`${name} has no script: only a script case can have a documented outcome.`);
    if (existsSync(path.replace(/\.documented\.json$/, '.expected.json'))) out.push(`${name} stands beside a recording, which wins: delete it.`);
    const { source } = JSON.parse(readFileSync(path, 'utf8')) as Partial<DocumentedOutcome>;
    if (!source?.guide || !source.version || !Number.isInteger(source.page) || !source.quote) out.push(`${name} must name its source: { guide, version, page, quote }.`);
    return out;
  });
}
