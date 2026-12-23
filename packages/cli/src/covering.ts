// What `napex test --covering` runs (docs/explanation/design/tests.md): the test classes that name the given classes and triggers, and what it prints about the selection.

import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import pc from 'picocolors';
import { namesUnit, type OpenedProject, type SourceUnit } from '@napex/project';
import { sym } from './format.ts';
import { CliError } from './invocation.ts';
import type { ClassResult } from './testrun.ts';

export interface Covering {
  /** The classes and triggers asked for, by name. */
  units: string[];
  /** Those no test class names: nothing ran for them. */
  uncovered: string[];
}

const FULL_CHECK = 'napex test --all';

/** The file behind a path, links followed; undefined when there is none. */
function realFile(path: string): string | undefined {
  try {
    return realpathSync(path);
  } catch {
    return undefined;
  }
}

/** The classes and triggers a word of the command line names: a file by its path, else every unit of that name. */
function unitsOf(project: OpenedProject, word: string, cwd: string): SourceUnit[] {
  const all: SourceUnit[] = [...new Set(project.classes.values()), ...project.triggers];
  const isPath = /[\\/]/.test(word) || /\.(cls|trigger|xml)$/i.test(word);
  if (!isPath) {
    const cls = project.classes.get(word.toLowerCase());
    const found = [...(cls ? [cls] : []), ...project.triggers.filter((t) => t.name.toLowerCase() === word.toLowerCase())];
    if (!found.length) throw new CliError(`no class or trigger ${word} in the project`);
    return found;
  }
  const source = word.replace(/-meta\.xml$/i, '');
  if (!/\.(cls|trigger)$/i.test(source)) throw new CliError(`--covering takes classes and triggers, and ${word} is neither. Run ${FULL_CHECK} after a change to other metadata`);
  const file = realFile(resolve(cwd, source));
  const found = file ? all.filter((u) => realFile(u.file) === file) : [];
  if (!found.length) throw new CliError(`no class or trigger ${word} in the project`);
  return found;
}

/** Of the test classes, those that name a unit the words stand for. */
export function selectCovering(project: OpenedProject, testClasses: string[], words: string[], cwd: string): Covering & { targets: string[]; selected: SourceUnit[] } {
  const units = [...new Set(words.flatMap((w) => unitsOf(project, w, cwd)))];
  const targets = new Set<string>();
  const uncovered: string[] = [];
  for (const unit of units) {
    const naming = testClasses.filter((t) => namesUnit(project, t, unit));
    for (const t of naming) targets.add(t);
    if (!naming.length) uncovered.push(unit.name);
  }
  return { units: units.map((u) => u.name), uncovered, targets: [...targets], selected: units };
}

/** Each compile error once, with the test classes it stops: one broken class is one mistake, however many tests name it. */
export function compileErrorLines(results: ClassResult[]): string[] {
  const stopped = new Map<string, string[]>();
  for (const r of results) {
    if (r.status !== 'compile-error') continue;
    const problem = r.compileProblem ?? '';
    stopped.set(problem, [...(stopped.get(problem) ?? []), r.className]);
  }
  return [...stopped].flatMap(([problem, names]) => [
    ` ${sym.fail} ${pc.red(`compile error: ${problem}`)}`,
    pc.dim(`     stops ${names.length} test class${names.length === 1 ? '' : 'es'}: ${names.join(', ')}`),
  ]);
}

/** What the run says about its selection: what nothing ran for, and that it is not the whole suite. */
export function coveringNote({ units, uncovered }: Covering): string {
  const covered = units.filter((u) => !uncovered.includes(u));
  return [
    ...(uncovered.length ? [pc.yellow(` No test class names ${uncovered.join(', ')}: nothing ran for ${uncovered.length === 1 ? 'it' : 'them'}.`)] : []),
    pc.dim(` ${covered.length ? `Only the test classes that name ${covered.join(', ')} ran. ` : ''}The full check is ${FULL_CHECK}.`),
  ].join('\n');
}
