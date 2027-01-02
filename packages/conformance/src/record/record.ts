// Recording a case in a scratch org: running its script or test class there, and the debug log a script comes back with.

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import type { DebugLine } from '@napex/apex-interpreter';
import { cleanOrg } from './clean-org.ts';
import { recordCoverage } from './coverage.ts';
import type { Case } from '../case.ts';
import type { Recording, TestRecording } from '../recordings.ts';
import { OtherOrgError } from '../scratch-orgs/pool.ts';
import { runAnonymousIn, runTestClassIn, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { writesNothing } from './writes-nothing.ts';
import { stepsOf, uncaughtLine, waitsOf } from '../steps.ts';

export const NO_LOG_LEFT = 'This org has reached its daily usage limit of apex log headers';
const LOG_LINE = /^\d{2}:\d{2}:\d{2}\.\d+ \(\d+\)\|/;
const USER_DEBUG = /^\d{2}:\d{2}:\d{2}\.\d+ \(\d+\)\|USER_DEBUG\|\[(\d+)\]\|(\w+)\|(.*)$/;

const decodeLog = (text: string): string => text.replaceAll('&#124;', '|');

export function parseDebugLog(log: string): DebugLine[] {
  const out: DebugLine[] = [];
  let current: DebugLine | null = null;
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

export async function recordTestCase(c: Case, org: ScratchOrg): Promise<TestRecording> {
  const methods = await runTestClassIn(org, basename(c.path, '.cls'), c.coverage);
  return {
    apiVersion: org.apiVersion,
    compiled: true,
    compileProblem: null,
    methods: methods.sort((x, y) => x.name.localeCompare(y.name)),
    ...(c.coverage && { coverage: await recordCoverage(c, org) }),
  };
}

async function recordedRun(c: Case, org: ScratchOrg, script: string): Promise<Omit<Recording, 'apiVersion'>> {
  const r = await runAnonymousIn(org, script);
  if (r.log.startsWith(NO_LOG_LEFT)) throw new OtherOrgError(`${c.id} got no debug log: the org has reached its daily limit of them, so its recording is left as it was`);
  let exception: Recording['exception'] = null;
  if (r.compiled && !r.success) {
    const msg = r.exceptionMessage;
    const i = msg.indexOf(': ');
    const line = /line (\d+)/.exec(r.exceptionStackTrace)?.[1];
    exception = { type: i < 0 ? msg : msg.slice(0, i), message: i < 0 ? '' : msg.slice(i + 2), line: line ? Number(line) : null };
  }
  return { compiled: r.compiled, compileProblem: r.compiled ? null : r.compileProblem || 'unknown', debug: parseDebugLog(r.log), exception };
}

async function recordedSteps(c: Case, org: ScratchOrg, steps: string[], waits: number[]): Promise<Omit<Recording, 'apiVersion'>> {
  if (steps.length === 1) return recordedRun(c, org, steps[0]!);
  const debug: DebugLine[] = [];
  for (const [i, step] of steps.entries()) {
    await delay((waits[i] ?? 0) * 1000);
    const run = await recordedRun(c, org, step);
    if (!run.compiled) return run;
    debug.push(...run.debug, ...(run.exception ? [uncaughtLine(run.exception)] : []));
  }
  return { compiled: true, compileProblem: null, debug, exception: null };
}

export async function recordCase(c: Case, org: ScratchOrg): Promise<Recording> {
  const source = readFileSync(c.path, 'utf8');
  const steps = stepsOf(source);
  const recording: Recording = { apiVersion: org.apiVersion, ...(await recordedSteps(c, org, steps, waitsOf(source))) };
  if (/^(dml|order|soql|triggers)\//.test(c.id) && (steps.length > 1 || (recording.compiled && !recording.exception)) && !writesNothing(c, source)) await cleanOrg(org, `after ${c.id}`);
  return recording;
}

const AT_ONCE = 10;

export async function recordQuietCases(cases: Case[], org: ScratchOrg): Promise<Map<string, Recording | Error>> {
  const quiet = cases.filter((c) => writesNothing(c, readFileSync(c.path, 'utf8')));
  const made = new Map<string, Recording | Error>();
  const next = quiet.values();
  const worker = async () => {
    for (const c of next) made.set(c.id, await recordCase(c, org).catch((err: Error) => err));
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, quiet.length) }, worker));
  return made;
}
