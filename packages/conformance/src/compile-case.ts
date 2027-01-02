// The compile kind of conformance case (`cases/compile/NNN-name.compile.cls`): classes and triggers between `// next class` lines, and for each the compile problem a check-only deploy reports, or none. A unit with a line `// helper` is loaded beside each unit that names it.

import { readFileSync, writeFileSync } from 'node:fs';
import { ApexSyntaxError } from '@napex/apex-interpreter';
import { compactJson } from './record/compact-json.ts';
import { runtimeForCase, type Knowledge } from './local/case-runtime.ts';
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
  trigger?: true;
}

export function compileUnits(source: string): CompileUnit[] {
  return source.split(NEXT_CLASS).flatMap((body) => {
    const [, kind, name] = /^(?!\/\/).*?\b(class|interface|enum|trigger)\s+(\w+)/m.exec(body) ?? [];
    if (!name) return [];
    const version = /^\/\/ apiVersion: ([\d.]+)$/m.exec(body)?.[1];
    return [{ name, body, apiVersion: version ? Number(version) : null, ...(kind === 'trigger' && { trigger: true as const }) }];
  });
}

export async function recordCompileCase(c: Case, org: ScratchOrg): Promise<CompileRecording> {
  const units = unitsOf(c);
  return recordingOf(units, await compileProblemsIn(org, units), org);
}

const unitsOf = (c: Case): CompileUnit[] => compileUnits(readFileSync(c.path, 'utf8'));

const verdictOf = (name: string, [problem, ...others]: CompileProblem[]): CompileRecording['classes'][number] => ({ name, problem: problem ?? null, ...(others.length && { others }) });

const recordingOf = (units: CompileUnit[], problems: Map<string, CompileProblem[]>, org: ScratchOrg): CompileRecording => ({
  apiVersion: org.apiVersion,
  classes: units.map(({ name }) => verdictOf(name, problems.get(name) ?? [])),
});

const CLASSES_PER_DEPLOY = 4000;

const hidesNoOtherName = (units: CompileUnit[]): boolean => units.every((u) => u.name.startsWith('Sb_'));

export function sharedDeploys(cases: Case[], most = CLASSES_PER_DEPLOY): { c: Case; units: CompileUnit[] }[][] {
  const deploys: { names: Set<string>; members: { c: Case; units: CompileUnit[] }[] }[] = [];
  for (const c of cases) {
    const units = unitsOf(c);
    if (!hidesNoOtherName(units)) continue;
    const names = units.map((u) => u.name.toLowerCase());
    let deploy = deploys.find((d) => d.names.size + names.length <= most && !names.some((n) => d.names.has(n)));
    if (!deploy) deploys.push((deploy = { names: new Set(), members: [] }));
    for (const n of names) deploy.names.add(n);
    deploy.members.push({ c, units });
  }
  return deploys.map((d) => d.members);
}

async function recordCompileCases(cases: Case[], org: ScratchOrg): Promise<Map<string, CompileRecording>> {
  const made = new Map<string, CompileRecording>();
  for (const members of sharedDeploys(cases)) {
    const problems = await compileProblemsIn(org, members.flatMap((m) => m.units));
    for (const { c, units } of members) made.set(c.id, recordingOf(units, problems, org));
  }
  return made;
}

const HELPER = /^\/\/ helper$/m;

function namedBy(unit: CompileUnit, units: CompileUnit[]): CompileUnit[] {
  const helpers = units.filter((u) => u !== unit && HELPER.test(u.body));
  const found = new Set([unit]);
  for (const from of found) for (const u of helpers) if (new RegExp(`\\b${u.name}\\b`, 'i').test(from.body)) found.add(u);
  return [...found].slice(1);
}

function problemsOf(c: Case, unit: CompileUnit, units: CompileUnit[], unknown?: Knowledge): CompileProblem[] {
  const runtime = runtimeForCase(c, CASES_DIR, unknown);
  try {
    const load = (u: CompileUnit, file: string) => (u.trigger ? runtime.loadTrigger(u.body, file, u.apiVersion) : runtime.loadClass(u.body, file, undefined, u.apiVersion));
    for (const u of namedBy(unit, units)) load(u, `${c.id}#${u.name}`);
    load(unit, c.id);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    return [{ message: err.message, line: err.errors[0]!.line }, ...err.errors.slice(1).filter((e) => e.org).map(({ message, line }) => ({ message, line }))];
  }
  return runtime.compileProblems().flatMap(({ file, message, line }) => (file.startsWith(`${c.id}#`) ? [] : [{ message, line }]));
}

export function compileProblems(c: Case, unknown?: Knowledge): CompileRecording['classes'] {
  const units = unitsOf(c);
  return units.map((unit) => verdictOf(unit.name, problemsOf(c, unit, units, unknown)));
}

const shown = (p: CompileProblem | null | undefined): string => (p === undefined ? 'no such class' : p ? `${JSON.stringify(p.message)} (line ${p.line})` : 'compiles');

function compareCompile(recorded: CompileRecording, classes: CompileRecording['classes']): string[] {
  const got = new Map(classes.map((x) => [x.name, x]));
  return recorded.classes.flatMap(({ name, problem, others }) => {
    const made = got.get(name);
    if (!others) return shown(problem) === shown(made?.problem) ? [] : [`${name}: expected ${shown(problem)}, got ${shown(made?.problem)}`];
    const expected = [problem!, ...others].map(shown);
    const found = [...(made?.problem ? [made.problem] : []), ...(made?.others ?? [])].map(shown);
    return [...expected.filter((p) => !found.includes(p)).map((p) => `${name}: expected ${p}, not found`), ...found.filter((p) => !expected.includes(p)).map((p) => `${name}: got ${p}, not expected`)];
  });
}

export const compileKind: CaseKind<CompileRecording, Pick<CompileRecording, 'classes'>> = {
  areas: ['compile'],
  claims: (name) => name.endsWith(SUFFIX),
  read: (path) => ({ expectedPath: expectedBeside(path, SUFFIX), variant: DEFAULT_VARIANT, switched: [] }),
  stub: (slug, { number }) => ({ name: `${number}-${slug}${SUFFIX}`, text: `// ${slug.replace(/-/g, ' ')}: say what the case shows, then one class after each line "// next class".\n` }),
  run(c) {
    const classes = compileProblems(c);
    return { shown: { classes }, made: { classes } };
  },
  record: recordCompileCase,
  recordTogether: recordCompileCases,
  recorded: (c) => readJson<CompileRecording>(c.expectedPath),
  write: (c, recording) => writeFileSync(c.expectedPath, `${compactJson(recording)}\n`),
  differences: (_c, recorded, made) => compareCompile(recorded, made.classes),
  shown: ({ classes }) => ({ classes }),
  classDirs: () => [],
};
