// Reachability: the classes and triggers that a test class or a script can reach, following the names its source mentions.

import { TestRunError } from '@napex/runtime';
import { recordStringWords } from './custom-metadata-words.ts';
import { flowActionClasses, flowsCalling } from './flow-actions.ts';
import type { Project, SourceClass, SourceTrigger, SourceUnit } from './sources.ts';

/** Identifiers in source, ignoring comments and string literals. */
function identifiers(source: string): Set<string> {
  // One pass, so `//` inside a string is not taken for a comment, nor `'` inside a comment for a string.
  const stripped = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$|'(?:\\.|[^'\\\n])*'/gm, ' ');
  return new Set(stripped.match(/[A-Za-z_][A-Za-z0-9_]*/g)?.map((s) => s.toLowerCase()) ?? []);
}

const byBareName = new WeakMap<Project, Map<string, SourceClass[]>>();

/** The classes a word can name: the project's, and each package's class of that name (`lib.Name`), since which one the code means depends on where it is read. */
function classesNamed(project: Project, word: string): SourceClass[] {
  let index = byBareName.get(project);
  if (!index) {
    index = new Map();
    for (const [key, cls] of project.classes) {
      const bare = key.slice(key.indexOf('.') + 1);
      const held = index.get(bare) ?? [];
      if (!held.includes(cls)) index.set(bare, [...held, cls]);
    }
    byBareName.set(project, index);
  }
  return index.get(word) ?? [];
}

/** Identifier-like words inside string literals, lowercase. */
function quotedWords(source: string): Set<string> {
  const strings = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ' ').match(/'(?:\\.|[^'\\\n])*'/g) ?? [];
  return new Set(strings.flatMap((s) => s.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []).map((w) => w.toLowerCase()));
}

/**
 * Classes and triggers the root class can reach, following every identifier
 * that names a known class. An over-approximation: a name in a local variable
 * that happens to match a class pulls the class in. A trigger is reached when
 * reached code names its object, also inside a string (docs/explanation/design/saves.md).
 */
export function reachable(project: Project, root: string): SourceUnit[] {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  return reachableFrom(project, [cls]);
}

/** The root class and the classes its own source names: what it most likely runs, where `reachable` is what it could. */
export function namedBy(project: Project, root: string): SourceUnit[] {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  return [...new Set([cls, ...[...wordsOf(cls).identifiers].flatMap((id) => classesNamed(project, id))])];
}

/** The object a trigger is on, lowercase. A trigger the parser rejects still names it in its first line. */
export function objectOfTrigger(t: SourceTrigger): string {
  const sobject = t.decl?.sobject ?? /\btrigger\s+\w+\s+on\s+([\w.]+)/i.exec(t.source)?.[1] ?? '';
  return sobject.toLowerCase().replace(/^schema\./, '');
}

/** Whether the root class's own source, its strings included, names the unit: a class by its name, a trigger by its object (docs/explanation/design/tests.md). A class names itself. */
export function namesUnit(project: Project, root: string, unit: SourceUnit): boolean {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  if (cls === unit) return true;
  const { identifiers: ids, quoted } = wordsOf(cls);
  if (unit.kind === 'trigger') {
    const sobject = objectOfTrigger(unit);
    return ids.has(sobject) || quoted.has(sobject);
  }
  const name = unit.name.toLowerCase();
  return (ids.has(name) || quoted.has(name)) && classesNamed(project, name).includes(unit);
}

/** Classes and triggers an anonymous script can reach, as `reachable` finds them. */
export function reachableFromScript(project: Project, source: string): SourceUnit[] {
  const ids = identifiers(source);
  return reachableFrom(project, [...ids].flatMap((id) => classesNamed(project, id)), ids);
}

const unitWords = new WeakMap<SourceUnit, { identifiers: Set<string>; quoted: Set<string> }>();

/** A unit's identifiers and quoted words, scanned once: every test class of a run reaches much the same units. */
function wordsOf(unit: SourceUnit): { identifiers: Set<string>; quoted: Set<string> } {
  let words = unitWords.get(unit);
  if (!words) unitWords.set(unit, (words = { identifiers: identifiers(unit.source), quoted: quotedWords(unit.source) }));
  return words;
}

/** What following names needs to know of a project, worked out once: every test class of a run follows the same units. */
interface Reach {
  triggers: readonly { t: SourceTrigger; sobject: string }[];
  /** The words that reach something besides the class they name: the objects of triggers and of flows that call Apex, and `forname`. */
  telling: ReadonlySet<string>;
  /** The classes the source's custom metadata records name. */
  inRecords: readonly SourceClass[];
  units: WeakMap<SourceUnit, UnitReach>;
}

interface UnitReach {
  /** The classes its identifiers name, in the order they are written. */
  classes: readonly SourceClass[];
  /** The classes its strings name. */
  quoted: readonly SourceClass[];
  /** Its telling words. A string counts too: dynamic DML names its object in one (`Schema.getGlobalDescribe().get('Account')`). */
  telling: readonly string[];
}

const reaches = new WeakMap<Project, Reach>();

function reachOf(project: Project): Reach {
  let reach = reaches.get(project);
  if (!reach) {
    const triggers = project.triggers.map((t) => ({ t, sobject: objectOfTrigger(t) }));
    const telling = new Set(['forname', ...triggers.map(({ sobject }) => sobject), ...flowsCalling(project).flatMap(({ object }) => object ?? [])]);
    reach = { triggers, telling, inRecords: [...recordStringWords(project)].flatMap((w) => classesNamed(project, w)), units: new WeakMap() };
    reaches.set(project, reach);
  }
  return reach;
}

function unitReach(project: Project, reach: Reach, unit: SourceUnit): UnitReach {
  let known = reach.units.get(unit);
  if (!known) {
    const words = wordsOf(unit);
    known = {
      classes: [...words.identifiers].flatMap((id) => classesNamed(project, id)),
      quoted: [...words.quoted].flatMap((w) => classesNamed(project, w)),
      telling: [...new Set([...words.quoted, ...words.identifiers])].filter((w) => reach.telling.has(w)),
    };
    reach.units.set(unit, known);
  }
  return known;
}

function reachableFrom(project: Project, roots: SourceClass[], rootIds: Set<string> = new Set()): SourceUnit[] {
  const reach = reachOf(project);
  const seen = new Map<string, SourceUnit>();
  const names = new Set(rootIds);
  const quoted = new Set<SourceClass>();
  const queue: SourceUnit[] = [...roots];
  for (;;) {
    while (queue.length) {
      const unit = queue.pop()!;
      if (seen.has(unit.file)) continue;
      seen.set(unit.file, unit);
      const words = unitReach(project, reach, unit);
      for (const word of words.telling) names.add(word);
      for (const cls of words.quoted) quoted.add(cls);
      for (const next of words.classes) if (!seen.has(next.file)) queue.push(next);
    }
    const fired = reach.triggers.filter(({ t, sobject }) => !seen.has(t.file) && names.has(sobject));
    // Reached code that loads a class by name reaches the classes the source's custom metadata records name, and those a string of reached code names
    // (a test that registers its logger class by name for a library that loads it with Type.forName).
    const named = names.has('forname') ? [...reach.inRecords, ...quoted].filter((c) => !seen.has(c.file)) : [];
    // A flow that can run calls its Apex actions by the name in its XML.
    const called = flowActionClasses(project, names).filter((c) => !seen.has(c.file));
    if (!fired.length && !named.length && !called.length) return [...seen.values()];
    queue.push(...fired.map(({ t }) => t), ...named, ...called);
  }
}
