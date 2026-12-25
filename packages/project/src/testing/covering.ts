// What `--covering` runs (docs/explanation/design/tests.md): the test classes that name the given classes and triggers.

import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import type { OpenedProject, SourceUnit } from '../open/index.ts';
import { namesUnit } from '../run/index.ts';
import { TestRefused } from './session.ts';

export interface Covering {
  units: string[];
  uncovered: string[];
}

export const FULL_CHECK = 'napex test --all';

function realFile(path: string): string | undefined {
  try {
    return realpathSync(path);
  } catch {
    return undefined;
  }
}

function unitsOf(project: OpenedProject, word: string, cwd: string): SourceUnit[] {
  const all: SourceUnit[] = [...new Set(project.classes.values()), ...project.triggers];
  const isPath = /[\\/]/.test(word) || /\.(cls|trigger|xml)$/i.test(word);
  if (!isPath) {
    const cls = project.classes.get(word.toLowerCase());
    const found = [...(cls ? [cls] : []), ...project.triggers.filter((t) => t.name.toLowerCase() === word.toLowerCase())];
    if (!found.length) throw new TestRefused(`no class or trigger ${word} in the project`);
    return found;
  }
  const source = word.replace(/-meta\.xml$/i, '');
  if (!/\.(cls|trigger)$/i.test(source)) throw new TestRefused(`--covering takes classes and triggers, and ${word} is neither. Run ${FULL_CHECK} after a change to other metadata`);
  const file = realFile(resolve(cwd, source));
  const found = file ? all.filter((u) => realFile(u.file) === file) : [];
  if (!found.length) throw new TestRefused(`no class or trigger ${word} in the project`);
  return found;
}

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
