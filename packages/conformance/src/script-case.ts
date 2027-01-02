// The script kind of conformance case (`cases/<area>/NNN-name.apex`): anonymous Apex, compared by its debug lines and uncaught exception, record Ids apart.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ID18, isId18 } from '@napex/apex-model';
import type { DebugLine, RunResult } from '@napex/apex-interpreter';
import type { Recording } from './recordings.ts';
import { CASES_DIR, expectedBeside, readJson, writeJson, type CaseDetails, type CaseKind } from './case.ts';
import { runtimeForCase, userFor } from './local/case-runtime.ts';
import { recordCase, recordQuietCases } from './record/record.ts';
import { parseCaseHeader } from './scratch-orgs/variants.ts';
import { runSteps } from './steps.ts';

export function maskIds<T extends { debug: DebugLine[]; exception: Recording['exception'] }>(run: T): T {
  const seen = new Map<string, number>();
  const number = (id: string) => {
    const key = id.slice(0, 15);
    if (!seen.has(key)) seen.set(key, seen.size + 1);
    return `<Id ${id.slice(0, 3)} #${seen.get(key)}>`;
  };
  const mask = (text: string) =>
    text
      .replace(/(Assignee|targetObjectId): ([0-9A-Za-z]{15})([;.])/g, (_, label: string, id: string, end: string) => `${label}: ${number(id)}${end}`)
      .replace(ID18, (id) => (isId18(id) ? number(id) : id))
      .replace(/(Salesforce System Error: )\d+-\d+(?: \(-?\d+\))+/g, '$1<number>')
      .replace(/^((?:System\.LimitException: )?Apex heap size too large: )\d+/, '$1<bytes>');
  return {
    ...run,
    debug: run.debug.map((d) => ({ ...d, message: mask(d.message) })),
    exception: run.exception && { ...run.exception, message: mask(run.exception.message) },
  };
}

function compareOutcomes(recorded: Recording, run: Omit<Recording, 'apiVersion'>): string[] {
  const expected = maskIds(recorded);
  const actual = maskIds(run);
  const diff: string[] = [];
  if (expected.compiled !== actual.compiled) {
    diff.push(`compiled: expected ${expected.compiled}, got ${actual.compiled}${expected.compileProblem ? ` — org says: ${expected.compileProblem}` : ""}${actual.compileProblem ? ` — local says: ${actual.compileProblem}` : ""}`);
    return diff;
  }
  if (!expected.compiled) {
    if (expected.compileProblem !== actual.compileProblem) diff.push(`compileProblem: expected ${JSON.stringify(expected.compileProblem)}, got ${JSON.stringify(actual.compileProblem)}`);
    return diff;
  }
  const n = Math.max(expected.debug.length, actual.debug.length);
  for (let i = 0; i < n; i++) {
    const e = expected.debug[i];
    const a = actual.debug[i];
    const fmt = (d?: DebugLine) => (d ? `[${d.line}] ${d.level} ${JSON.stringify(d.message)}` : '(none)');
    if (!e || !a || e.line !== a.line || e.level !== a.level || e.message !== a.message) {
      diff.push(`debug #${i + 1}: expected ${fmt(e)}, got ${fmt(a)}`);
    }
  }
  const ex = (x: Recording['exception']) => (x ? `${x.type}: ${x.message} (line ${x.line})` : 'none');
  if (ex(expected.exception) !== ex(actual.exception)) {
    diff.push(`exception: expected ${ex(expected.exception)}, got ${ex(actual.exception)}`);
  }
  return diff;
}

export function apexDetails(path: string, suffix: string): CaseDetails {
  const source = readFileSync(path, 'utf8');
  const classesDir = join(dirname(path), 'classes');
  return { expectedPath: expectedBeside(path, suffix), ...(existsSync(classesDir) && { classesDir }), ...parseCaseHeader(source), user: userFor(source) };
}

export const scriptKind: CaseKind<Recording, Omit<Recording, 'apiVersion'>> = {
  areas: [],
  claims: (name) => name.endsWith('.apex'),
  read: (path) => apexDetails(path, '.apex'),
  stub: (slug, { number }) => ({ name: `${number}-${slug}.apex`, text: `// ${slug.replace(/-/g, ' ')}: say what the case shows, then show each value with System.debug, one per line.\n` }),
  run(c) {
    const actual: RunResult = runSteps(runtimeForCase(c, CASES_DIR), readFileSync(c.path, 'utf8'), c.id);
    const shown = { debug: actual.debug, end: actual };
    return actual.notImplemented ? { shown, gap: actual.notImplemented } : { shown, made: actual };
  },
  record: recordCase,
  recordTogether: recordQuietCases,
  recorded: (c) => readJson<Recording>(c.expectedPath),
  write: (c, recording) => writeJson(c.expectedPath, recording),
  differences: (_c, recorded, made) => compareOutcomes(recorded, made),
  shown: (recording) => ({ debug: recording.debug, end: { ...recording, notImplemented: null } }),
  classDirs: (c) => (c.classesDir ? [c.classesDir] : []),
};
