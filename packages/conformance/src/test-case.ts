// The test class kind of conformance case (`cases/<area>/Tst_Name.cls`): an Apex test run compared method by method, and for a `// coverage` case the lines counted and covered.

import { readFileSync } from 'node:fs';
import { basename, dirname, extname, relative } from 'node:path';
import { ApexSyntaxError, TestRunError, linesThatCount, type TestMethodResult, type TestRun } from '@napex/apex-interpreter';
import { CASES_DIR, readJson, writeJson, type CaseKind } from './case.ts';
import { runtimeForCase, sourceFilesIn } from './local/case-runtime.ts';
import { compareCoverage, coveragePath, ownFiles, writeCoverage } from './record/coverage.ts';
import { recordTestCase } from './record/record.ts';
import type { CoverageRecording, TestRecording, UnitCoverage } from './recordings.ts';
import { apexDetails, maskIds } from './script-case.ts';

type TestRan = Pick<TestRecording, 'compiled' | 'compileProblem' | 'methods'> & { coverage?: Pick<CoverageRecording, 'units'> };

function compareTests(recorded: TestRan, run: TestRan): string[] {
  if (recorded.compiled !== run.compiled) return [`compiled: expected ${recorded.compiled}, got ${run.compiled}`];
  if (!recorded.compiled) {
    return recorded.compileProblem === run.compileProblem ? [] : [`compileProblem: expected ${JSON.stringify(recorded.compileProblem)}, got ${JSON.stringify(run.compileProblem)}`];
  }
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

function coverageOf(path: string, run: TestRun, files: string[]): UnitCoverage[] {
  return files.map((own) => {
    const kind = own.endsWith('.trigger') ? ('trigger' as const) : ('class' as const);
    const file = relative(CASES_DIR, own);
    const lines = linesThatCount(kind, readFileSync(own, 'utf8'), file);
    const hit = new Set(run.coverage?.[file]);
    return { name: basename(own, extname(own)), kind, covered: lines.filter((l) => hit.has(l)), uncovered: lines.filter((l) => !hit.has(l)) };
  });
}

const stubName = (slug: string) => `Tst_${slug.replace(/(?:^|-)([a-z0-9])/g, (_, c: string) => c.toUpperCase())}`;

export const testKind: CaseKind<TestRecording, TestRan> = {
  areas: ['tests', 'coverage'],
  claims: (name, folder) => name.endsWith('.cls') && basename(folder) !== 'classes',
  read: (path) => apexDetails(path, '.cls'),
  stub: (slug, { area }) => ({
    name: `${stubName(slug)}.cls`,
    text: `${area === 'coverage' ? '// coverage\n' : ''}// ${slug.replace(/-/g, ' ')}: say what the case shows, then one test method for each thing it shows.\n@IsTest\nprivate class ${stubName(slug)} {\n    @IsTest\n    static void shows() {\n    }\n}\n`,
  }),
  run(c) {
    const runtime = runtimeForCase(c, CASES_DIR);
    let run: TestRun;
    try {
      for (const f of sourceFilesIn(dirname(c.path), '.cls')) runtime.loadClass(f.text, relative(CASES_DIR, f.path), undefined, f.apiVersion);
      run = runtime.runTests(basename(c.path, '.cls'));
    } catch (err) {
      if (!(err instanceof ApexSyntaxError) && !(err instanceof TestRunError)) throw err;
      return { shown: { debug: [], end: { compiled: false, compileProblem: err.message, debug: [], exception: null, notImplemented: null } }, problem: err.message };
    }
    const shown = { tests: run.methods };
    const gap = run.methods.find((m) => m.notImplemented)?.notImplemented;
    if (gap) return { shown, gap };
    const made = { compiled: run.compiled, compileProblem: run.compileProblem, methods: run.methods };
    return { shown, made: c.coverage ? { ...made, coverage: { units: coverageOf(c.path, run, ownFiles(c)) } } : made };
  },
  record: recordTestCase,
  recorded(c) {
    const recording = readJson<TestRecording>(c.expectedPath);
    if (!c.coverage) return recording;
    const coverage = readJson<CoverageRecording>(coveragePath(c));
    return recording && coverage && { ...recording, coverage };
  },
  write(c, { coverage, ...recording }) {
    writeJson(c.expectedPath, recording);
    if (coverage) writeCoverage(c, coverage);
  },
  differences: (c, recorded, made) => [...compareTests(recorded, made), ...(c.coverage ? compareCoverage(recorded.coverage!.units, made.coverage!.units) : [])],
  shown: (recording) => ({ tests: recording.methods }),
  classDirs: (c) => [...(c.classesDir ? [c.classesDir] : []), dirname(c.path)],
  assertsInOrg: true,
};
