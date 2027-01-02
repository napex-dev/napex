// A conformance case: what each kind of case says about itself, and what a run of one gives.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DebugLine, RunResult, TestMethodResult } from '@napex/apex-interpreter';
import type { CompileRecording } from './recordings.ts';
import type { ScratchOrg } from './scratch-orgs/scratch-org.ts';
import type { Switch } from './scratch-orgs/variants.ts';
import type { UiAnswer } from './uiapi/uiapi-case.ts';
import type { SessionFor } from './uiapi/uiapi-user.ts';

export const CASES_DIR = fileURLToPath(new URL('../cases', import.meta.url));

export interface Case {
  kind: 'script' | 'test' | 'uiapi' | 'compile';
  id: string;
  path: string;
  expectedPath: string;
  classesDir?: string;
  variant: string;
  switched: Switch[];
  coverage?: true;
  user?: { timeZone: string; locale: string };
}

export type CaseDetails = Omit<Case, 'kind' | 'id' | 'path'>;

export type Shown =
  | { debug: DebugLine[]; end?: RunResult }
  | { tests: TestMethodResult[] }
  | { answer: UiAnswer }
  | { classes: CompileRecording['classes'] };

export type Outcome = { id: string; ms: number; shown: Shown } & (
  | { status: 'pass' }
  | { status: 'fail'; diff: string[] }
  | { status: 'not-implemented'; feature: string }
  | { status: 'unrecorded' }
);

type LocalRun<M> = { shown: Shown } & ({ made: M } | { gap: string } | { problem: string });

export interface CaseKind<R = unknown, M = unknown> {
  areas: readonly string[];
  claims(name: string, folder: string): boolean;
  read(path: string): CaseDetails;
  stub(slug: string, at: { area: string; number: string }): { name: string; text: string };
  run(c: Case): LocalRun<M>;
  record(c: Case, org: ScratchOrg, sessionFor: SessionFor): Promise<R & M>;
  recordTogether?(cases: Case[], org: ScratchOrg): Promise<Map<string, (R & M) | Error>>;
  recorded(c: Case): R | undefined;
  write(c: Case, recording: R): void;
  differences(c: Case, recorded: R, made: M): string[];
  shown(recording: R): Shown;
  classDirs(c: Case): string[];
  assertsInOrg?: true;
}

export const expectedBeside = (path: string, suffix: string): string => `${path.slice(0, -suffix.length)}.expected.json`;

export const readJson = <T>(path: string): T | undefined => (existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : undefined);

export const writeJson = (path: string, value: unknown): void => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

const filesIn = (dir: string | undefined, extension: string): string[] => (dir ? readdirSync(dir).filter((f) => f.endsWith(extension)).sort().map((f) => join(dir, f)) : []);

export const classFiles = (dir: string | undefined): string[] => filesIn(dir, '.cls');

export const triggerFiles = (dir: string | undefined): string[] => filesIn(dir, '.trigger');
