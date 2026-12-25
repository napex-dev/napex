// The compile kind of conformance case (`cases/compile/NNN-name.compile.cls`): classes between `// next class` lines, and for each the compile problem a check-only deploy reports, or none.

import { readFileSync, writeFileSync } from 'node:fs';
import { ApexSyntaxError } from '@napex/apex-interpreter';
import { compactJson } from './record/compact-json.ts';
import { runtimeForCase } from './local/case-runtime.ts';
import type { CompileProblem, CompileRecording } from './recordings.ts';
import { compileProblemsIn } from './scratch-orgs/deploy.ts';
import { DEFAULT_VARIANT } from './scratch-orgs/variants.ts';
import { CASES_DIR, expectedBeside, readJson, type Case, type CaseKind } from './case.ts';
import type { ScratchOrg } from './scratch-orgs/scratch-org.ts';

const SUFFIX = '.compile.cls';

const NEXT_CLASS = /^\/\/ next class\b.*\n/m;

export interface CompileUnit {
  name: string;
  body: string;
  apiVersion: number | null;
}

export function compileUnits(source: string): CompileUnit[] {
  return source.split(NEXT_CLASS).flatMap((body) => {
    const name = /^(?!\/\/).*?\b(?:class|interface|enum)\s+(\w+)/m.exec(body)?.[1];
    if (!name) return [];
    const version = /^\/\/ apiVersion: ([\d.]+)$/m.exec(body)?.[1];
    return [{ name, body, apiVersion: version ? Number(version) : null }];
  });
}

export async function recordCompileCase(c: Case, org: ScratchOrg): Promise<CompileRecording> {
  const units = compileUnits(readFileSync(c.path, 'utf8'));
  const problems = await compileProblemsIn(org, units);
  return { apiVersion: org.apiVersion, classes: units.map(({ name }) => ({ name, problem: problems.get(name) ?? null })) };
}

function problemOf(c: Case, unit: CompileUnit): CompileProblem | null {
  const runtime = runtimeForCase(c, CASES_DIR);
  try {
    runtime.loadClass(unit.body, c.id, undefined, unit.apiVersion);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    return { message: err.message, line: err.errors[0]!.line };
  }
  const problem = runtime.compileProblem();
  return problem && { message: problem.message, line: problem.line };
}

const shown = (p: CompileProblem | null | undefined): string => (p === undefined ? 'no such class' : p ? `${JSON.stringify(p.message)} (line ${p.line})` : 'compiles');

function compareCompile(recorded: CompileRecording, classes: CompileRecording['classes']): string[] {
  const got = new Map(classes.map((x) => [x.name, x.problem]));
  return recorded.classes.flatMap(({ name, problem }) => (shown(problem) === shown(got.get(name)) ? [] : [`${name}: expected ${shown(problem)}, got ${shown(got.get(name))}`]));
}

export const compileKind: CaseKind<CompileRecording, Pick<CompileRecording, 'classes'>> = {
  areas: ['compile'],
  claims: (name) => name.endsWith(SUFFIX),
  read: (path) => ({ expectedPath: expectedBeside(path, SUFFIX), variant: DEFAULT_VARIANT, switched: [] }),
  stub: (slug, { number }) => ({ name: `${number}-${slug}${SUFFIX}`, text: `// ${slug.replace(/-/g, ' ')}: say what the case shows, then one class after each line "// next class".\n` }),
  run(c) {
    const classes = compileUnits(readFileSync(c.path, 'utf8')).map((unit) => ({ name: unit.name, problem: problemOf(c, unit) }));
    return { shown: { classes }, made: { classes } };
  },
  record: recordCompileCase,
  recorded: (c) => readJson<CompileRecording>(c.expectedPath),
  write: (c, recording) => writeFileSync(c.expectedPath, `${compactJson(recording)}\n`),
  differences: (_c, recorded, made) => compareCompile(recorded, made.classes),
  shown: ({ classes }) => ({ classes }),
  classDirs: () => [],
};
