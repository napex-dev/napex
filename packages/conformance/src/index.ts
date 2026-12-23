// Conformance harness: small anonymous Apex scripts, run once in a real scratch
// org (recorded), then run locally on every commit and compared.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ID18, isId18 } from '@napex/plugin-api';
import { ApexSyntaxError, TestRunError, createRuntime, linesThatCount, type DebugLine, type RunResult, type Runtime, type TestMethodResult, type TestRun } from '@napex/runtime';
import { diskFile, diskTree, flowDefinitionsUnder, slashed, type FlowDefinition, type SourceTree } from '@napex/mirror';
import { apiVersionOf, readComponents, readFeatureParameters, readLabels } from '@napex/project';
import { stdlib, visualforceComponentsOf } from '@napex/stdlib';
import { compareCoverage, coveragePath, ownFiles, type CoverageRecording, type UnitCoverage } from './coverage.ts';
import { outcomeFile } from './documented.ts';
import { ORG_SOURCE_DIR, scratchSchema } from './schema.ts';
import { parseCaseHeader, type Switch } from './variants.ts';

export * from './variants.ts';
export * from './numbering.ts';
export * from './schema.ts';
export * from './platform-checks.ts';
export * from './parse-cache.ts';
export * from './record.ts';
export * from './coverage.ts';
export * from './documented.ts';
export * from './scratch-org.ts';
export * from './deploy.ts';

export const CASES_DIR = fileURLToPath(new URL('../cases', import.meta.url));
const ORG_TRIGGERS_DIR = join(ORG_SOURCE_DIR, 'default', 'triggers');

/**
 * The user anonymous-script cases run as: Europe/Paris, da_DK. The scratch org's user is America/Los_Angeles, en_US today
 * (last modified 2026-12-17), so the script cases recorded with a Paris user (dates/002, soql/072) predate a change to that
 * user. Re-recording them removes the split with SCRATCH_TEST_USER below; until then both stay (docs/explanation/design/language.md).
 */
export const SCRATCH_USER = { timeZone: 'Europe/Paris', locale: 'da_DK' };
/**
 * The user a test class runs as: the org user as it is now (America/Los_Angeles, en_US; cases userinfo/007 and
 * tests/Tst_B4_CronTimeZone, which record UserInfo.getTimeZone() in a test). Only the Paris-recorded script cases need a
 * re-record to drop this split.
 */
export const SCRATCH_TEST_USER = { timeZone: 'America/Los_Angeles', locale: 'en_US' };
/** The scratch org as a run sees it, per variant and switched settings: the variant's standard schema with the org's source on top (docs/explanation/design/project.md). */
const orgs = new Map<string, ReturnType<typeof scratchSchema>>();
/** The scratch org's custom labels, from its source (packages/conformance/org). */
let labels: ReadonlyMap<string, string> | undefined;
/** The scratch org's feature parameters, from its source. */
let featureParameters: ReturnType<typeof readFeatureParameters> | undefined;
let source: SourceTree | undefined;
/** The scratch org's active flows, from its source. */
let flows: ReadonlyMap<string, FlowDefinition> | undefined;

/** What the org did. Stored next to each case as <name>.expected.json. */
export interface Recording {
  apiVersion: string;
  compiled: boolean;
  compileProblem: string | null;
  debug: DebugLine[];
  exception: { type: string; message: string; line: number | null } | null;
}

/** What the org did with a test class (a test case): each method's outcome, by method name. */
export interface TestRecording {
  apiVersion: string;
  compiled: boolean;
  compileProblem: string | null;
  methods: TestMethodResult[];
}

export interface Case {
  /**
   * A script runs as anonymous Apex. A test is a test class (a .cls file
   * outside a classes/ folder) run as a test class.
   */
  kind: 'script' | 'test';
  /** Path relative to the cases folder, e.g. "core/001-integer-add.apex". */
  id: string;
  path: string;
  expectedPath: string;
  /**
   * The suite's `classes/` folder, if any: top-level .cls files deployed to the
   * scratch org before recording and loaded locally before each case. Class
   * names share one org across suites, so prefix them with the suite (Obj_*).
   */
  classesDir?: string;
  /** The org variant the case was recorded in: its `// variant:` header, `default` without one. */
  variant: string;
  /** The settings the case's `// switch:` header switches in the default org before recording. */
  switched: Switch[];
  /** A test case with a `// coverage` header: the org's coverage is recorded and compared too (coverage.ts). */
  coverage?: true;
}

/** `documented`: the case was checked against its documented outcome, not a recording (docs/explanation/design/principles.md). */
export type Outcome = { id: string; ms: number; actual: RunResult; tests?: TestMethodResult[]; documented?: true } & (
  | { status: 'pass' }
  | { status: 'fail'; diff: string[] }
  | { status: 'not-implemented'; feature: string }
  | { status: 'unrecorded' }
);

export function listCases(filter?: string, dir = CASES_DIR): Case[] {
  // A test class's header is in its .cls file, as comment lines at the top.
  const out: Case[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.apex') || (name.endsWith('.cls') && basename(d) !== 'classes')) {
        // With `/` on every system: the known gaps, the platform layer's tables and the reports name cases so.
        const id = slashed(relative(dir, p));
        const classesDir = join(d, 'classes');
        if (!filter || id.includes(filter)) {
          out.push({
            kind: name.endsWith('.cls') ? 'test' : 'script',
            id,
            path: p,
            expectedPath: p.replace(/\.(apex|cls)$/, '.expected.json'),
            ...(existsSync(classesDir) ? { classesDir } : {}),
            ...parseCaseHeader(readFileSync(p, 'utf8')),
          });
        }
      }
    }
  };
  walk(dir);
  return out;
}

// ---------- Local check ----------

/** Runs one case locally. A crash inside the run is that case's failure, not the end of the whole run. */
export function checkCase(c: Case): Outcome {
  const start = performance.now();
  try {
    return runCheck(c, start);
  } catch (err) {
    const message = `crashed: ${err instanceof Error ? err.message : String(err)}`;
    const actual: RunResult = { compiled: false, compileProblem: message, debug: [], exception: null, notImplemented: null };
    return { id: c.id, ms: performance.now() - start, actual, status: 'fail', diff: [message] };
  }
}

function runCheck(c: Case, start: number): Outcome {
  const key = `${c.variant}|${c.switched.map((w) => `${w.setting}=${w.value}`).join(',')}`;
  // The settings a case switches in the default org (`// switch:`) hold while it runs.
  if (!orgs.has(key)) orgs.set(key, scratchSchema(c.variant, CASES_DIR, Object.fromEntries(c.switched.map((w) => [w.setting, w.value]))));
  const { org, setup } = orgs.get(key)!;
  source ??= diskTree(ORG_SOURCE_DIR);
  labels ??= readLabels([{ tree: source }]);
  flows ??= flowDefinitionsUnder(source);
  featureParameters ??= readFeatureParameters([{ tree: source }]);
  const runtime = createRuntime({ plugins: [...stdlib, visualforceComponentsOf(readComponents([source]))], orgTypes: org, setupData: setup, user: c.kind === 'test' ? SCRATCH_TEST_USER : SCRATCH_USER, labels, featureParameters, flows, coverage: c.coverage });
  // The org's own triggers (Sb_Event_Trg) are deployed in every scratch org, so every case runs with them.
  for (const f of triggerFiles(ORG_TRIGGERS_DIR)) runtime.loadTrigger(readFileSync(f, 'utf8'), relative(CASES_DIR, f));
  // A class with a `-meta.xml` beside it compiles at that apiVersion (case url/010).
  for (const f of classFiles(c.classesDir)) runtime.loadClass(readFileSync(f, 'utf8'), relative(CASES_DIR, f), undefined, apiVersionOf(diskFile(f)));
  for (const f of triggerFiles(c.classesDir)) runtime.loadTrigger(readFileSync(f, 'utf8'), relative(CASES_DIR, f), apiVersionOf(diskFile(f)));
  if (c.kind === 'test') return checkTestCase(c, runtime, start);
  const actual = runtime.runAnonymous(readFileSync(c.path, 'utf8'), c.id);
  const base = { id: c.id, ms: performance.now() - start, actual };
  const outcome = outcomeFile(c);
  if (!outcome) return { ...base, status: 'unrecorded' };
  const expected = JSON.parse(readFileSync(outcome.path, 'utf8')) as Recording;
  const found = outcome.documented ? { ...base, documented: true as const } : base;
  if (actual.notImplemented) return { ...found, status: 'not-implemented', feature: actual.notImplemented };
  const diff = compare(expected, actual);
  return diff.length ? { ...found, status: 'fail', diff } : { ...found, status: 'pass' };
}

function checkTestCase(c: Case, runtime: Runtime, start: number): Outcome {
  const name = basename(c.path, '.cls');
  // The folder's other classes were deployed with it; a test class may use them.
  let run: TestRun;
  try {
    for (const f of classFiles(dirname(c.path))) runtime.loadClass(readFileSync(f, 'utf8'), relative(CASES_DIR, f), undefined, apiVersionOf(diskFile(f)));
    run = runtime.runTests(name);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError) && !(err instanceof TestRunError)) throw err;
    const actual: RunResult = { compiled: false, compileProblem: err.message, debug: [], exception: null, notImplemented: null };
    return { id: c.id, ms: performance.now() - start, actual, status: 'fail', diff: [err.message] };
  }
  const actual: RunResult = { compiled: run.compiled, compileProblem: run.compileProblem, debug: [], exception: null, notImplemented: null };
  const base = { id: c.id, ms: performance.now() - start, actual, tests: run.methods };
  const gap = run.methods.find((m) => m.notImplemented)?.notImplemented;
  if (!existsSync(c.expectedPath)) return { ...base, status: 'unrecorded' };
  if (gap) return { ...base, status: 'not-implemented', feature: gap };
  const expected = JSON.parse(readFileSync(c.expectedPath, 'utf8')) as TestRecording;
  const diff = compareTests(expected, run);
  if (diff.length) return { ...base, status: 'fail', diff };
  if (!c.coverage) return { ...base, status: 'pass' };
  if (!existsSync(coveragePath(c))) return { ...base, status: 'unrecorded' };
  const lines = compareCoverage((JSON.parse(readFileSync(coveragePath(c), 'utf8')) as CoverageRecording).units, coverageOf(c, run));
  return lines.length ? { ...base, status: 'fail', diff: lines } : { ...base, status: 'pass' };
}

/** The coverage of a run, per class and trigger of the case: the lines that count, split by whether the run hit them. */
function coverageOf(c: Case, run: TestRun): UnitCoverage[] {
  return ownFiles(c).map((path) => {
    const kind = path.endsWith('.trigger') ? ('trigger' as const) : ('class' as const);
    const file = relative(CASES_DIR, path);
    const lines = linesThatCount(kind, readFileSync(path, 'utf8'), file);
    const hit = new Set(run.coverage?.[file]);
    return { name: basename(path, extname(path)), kind, covered: lines.filter((l) => hit.has(l)), uncovered: lines.filter((l) => !hit.has(l)) };
  });
}

function compareTests(recorded: TestRecording, run: TestRun): string[] {
  if (recorded.compiled !== run.compiled) return [`compiled: expected ${recorded.compiled}, got ${run.compiled}`];
  if (!recorded.compiled) {
    return recorded.compileProblem === run.compileProblem ? [] : [`compileProblem: expected ${JSON.stringify(recorded.compileProblem)}, got ${JSON.stringify(run.compileProblem)}`];
  }
  // Each method masks its own Ids: methods are separate transactions.
  const fmt = (m: TestMethodResult | undefined) => {
    if (!m) return '(none)';
    const masked = maskIds({ debug: [], exception: { type: '', message: `${m.message ?? ''}\n${m.stackTrace ?? ''}`, line: null } }).exception!.message;
    return `${m.outcome} ${JSON.stringify(masked)}`;
  };
  const byName = (ms: TestMethodResult[]) => new Map(ms.map((m) => [m.name.toLowerCase(), m]));
  const [e, a] = [byName(recorded.methods), byName(run.methods)];
  const diff: string[] = [];
  for (const key of [...new Set([...e.keys(), ...a.keys()])].sort()) {
    const [x, y] = [fmt(e.get(key)), fmt(a.get(key))];
    if (x !== y) diff.push(`${e.get(key)?.name ?? a.get(key)?.name}: expected ${x}, got ${y}`);
  }
  return diff;
}

export function classFiles(dir: string | undefined): string[] {
  return dir ? readdirSync(dir).filter((f) => f.endsWith('.cls')).sort().map((f) => join(dir, f)) : [];
}

/** A suite's triggers: .trigger files in its classes/ folder, on objects only that suite uses. */
export function triggerFiles(dir: string | undefined): string[] {
  return dir ? readdirSync(dir).filter((f) => f.endsWith('.trigger')).sort().map((f) => join(dir, f)) : [];
}

/**
 * A run's record Ids replaced by `<Id 001 #1>`: key prefix, and the order the
 * Id first appeared in the run, so the same Id twice still compares equal but
 * the org's Ids and the local ones need not (docs/explanation/design/data.md).
 */
export function maskIds<T extends { debug: DebugLine[]; exception: Recording['exception'] }>(run: T): T {
  const seen = new Map<string, number>();
  const number = (id: string) => {
    const key = id.slice(0, 15);
    if (!seen.has(key)) seen.set(key, seen.size + 1);
    return `<Id ${id.slice(0, 3)} #${seen.get(key)}>`;
  };
  // Some org messages name a record by its 15-character Id: a duplicate assignment's assignee (sobjects/109), an email's target (messaging/122).
  const mask = (text: string) =>
    text
      .replace(/(Assignee|targetObjectId): ([0-9A-Za-z]{15})([;.])/g, (_, label: string, id: string, end: string) => `${label}: ${number(id)}${end}`)
      .replace(ID18, (id) => (isId18(id) ? number(id) : id));
  return {
    ...run,
    debug: run.debug.map((d) => ({ ...d, message: mask(d.message) })),
    exception: run.exception && { ...run.exception, message: mask(run.exception.message) },
  };
}

function compare(recorded: Recording, run: RunResult): string[] {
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

