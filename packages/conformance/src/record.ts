// Recording a case in a scratch org: running its script or test class there, and the debug log a script comes back with.

import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DebugLine } from '@napex/runtime';
import { recordCoverage } from './coverage.ts';
import { dropDocumented } from './documented.ts';
import type { Case, Recording, TestRecording } from './index.ts';
import { runAnonymousIn, runTestClassIn, type ScratchOrg } from './scratch-org.ts';

/** Deletes the records a recorded case committed (packages/conformance/org/clean.apex). */
const CLEAN_SCRIPT = fileURLToPath(new URL('../org/clean.apex', import.meta.url));

const LOG_LINE = /^\d{2}:\d{2}:\d{2}\.\d+ \(\d+\)\|/;
const USER_DEBUG = /^\d{2}:\d{2}:\d{2}\.\d+ \(\d+\)\|USER_DEBUG\|\[(\d+)\]\|(\w+)\|(.*)$/;

/**
 * The org's debug log writes `|` in a message as `&#124;`, which would end a log field. No other entity is
 * decoded: a message with `&lt;` is the program's own (case strings/001 prints escapeHtml4).
 */
const decodeLog = (text: string): string => text.replaceAll('&#124;', '|');

/** Extracts USER_DEBUG entries from a debug log, joining multi-line messages. */
export function parseDebugLog(log: string): DebugLine[] {
  const out: DebugLine[] = [];
  let current: DebugLine | null = null;
  // A log ends with a newline; drop it so it is not added to the last message.
  for (const line of log.replace(/\n$/, '').split('\n')) {
    const m = USER_DEBUG.exec(line);
    if (m) {
      current = { line: Number(m[1]), level: m[2]!, message: m[3]! };
      out.push(current);
    } else if (current && !LOG_LINE.test(line)) {
      current.message += `\n${line}`;
    } else {
      current = null;
    }
  }
  return out.map((d) => ({ ...d, message: decodeLog(d.message) }));
}

/** Runs a test case's class in the org; its classes must be deployed (deployClasses). A coverage case records the org's coverage as well. */
export async function recordTestCase(c: Case, org: ScratchOrg): Promise<TestRecording> {
  const methods = await runTestClassIn(org, basename(c.path, '.cls'), c.coverage);
  if (c.coverage) await recordCoverage(c, org);
  const recording: TestRecording = {
    apiVersion: org.apiVersion,
    compiled: true, // deploying compiled the class
    compileProblem: null,
    methods: methods.sort((x, y) => x.name.localeCompare(y.name)),
  };
  writeFileSync(c.expectedPath, `${JSON.stringify(recording, null, 2)}\n`);
  return recording;
}

/** Runs a script case in the org; its classes must be deployed (deployClasses). */
export async function recordCase(c: Case, org: ScratchOrg): Promise<Recording> {
  const r = await runAnonymousIn(org, readFileSync(c.path, 'utf8'));
  let exception: Recording['exception'] = null;
  if (r.compiled && !r.success) {
    const msg = r.exceptionMessage;
    const i = msg.indexOf(': ');
    const line = /line (\d+)/.exec(r.exceptionStackTrace)?.[1];
    exception = { type: i < 0 ? msg : msg.slice(0, i), message: i < 0 ? '' : msg.slice(i + 2), line: line ? Number(line) : null };
  }
  const recording: Recording = {
    apiVersion: org.apiVersion,
    compiled: r.compiled,
    compileProblem: r.compiled ? null : r.compileProblem || 'unknown',
    debug: parseDebugLog(r.log),
    exception,
  };
  writeFileSync(c.expectedPath, `${JSON.stringify(recording, null, 2)}\n`);
  dropDocumented(c);
  // A script that does not throw commits its records; the next case must start with none (docs/explanation/design/data.md).
  if (/^(dml|soql|triggers)\//.test(c.id) && recording.compiled && !recording.exception) {
    const clean = await runAnonymousIn(org, readFileSync(CLEAN_SCRIPT, 'utf8'));
    if (!clean.success) throw new Error(`cleaning the org after ${c.id} failed: ${clean.exceptionMessage || clean.compileProblem}`);
  }
  return recording;
}
