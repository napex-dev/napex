// Reachability: the classes and triggers that a test class or a script can reach, following the names its source mentions.

import { TestRunError, type LaterUnits } from '@napex/apex-interpreter';
import { spellingsWithin } from '@napex/apex-model';
import { customMetadataUnder, type XmlNode } from '@napex/schema';
import { codeOnly, withoutComments, type OpenedProject, type SourceClass, type SourceTrigger, type SourceUnit } from '../open/index.ts';

function identifiers(source: string): Set<string> {
  return new Set(codeOnly(source).match(/[A-Za-z_][A-Za-z0-9_]*/g)?.map((s) => s.toLowerCase()) ?? []);
}

const TEST_FOR = /@istest\s*\([^)]*\btestfor\s*=\s*'([^']*)'/gi;

function classesInTestFor(source: string): string[] {
  if (!/\btestfor\b/i.test(source)) return [];
  const targets = [...withoutComments(source).matchAll(TEST_FOR)].flatMap(([, list]) => list!.split(','));
  return targets.flatMap((target) => /^\s*apexclass:(.*)$/i.exec(target)?.[1]?.toLowerCase().match(/\w+/g) ?? []);
}

const byBareName = new WeakMap<OpenedProject, Map<string, SourceClass[]>>();

function classesNamed(project: OpenedProject, word: string): SourceClass[] {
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

function quotedWords(source: string): Set<string> {
  const strings = withoutComments(source).match(/'(?:\\.|[^'\\\n])*'/g) ?? [];
  return new Set(strings.flatMap((s) => s.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []).map((w) => w.toLowerCase()));
}

export function isTestClass(source: string): boolean {
  const code = codeOnly(source);
  const head = /\bclass\b/i.exec(code);
  return !!head && /@istest\b/i.test(code.slice(0, head.index));
}

export function reachable(project: OpenedProject, root: string, { literals = false } = {}): SourceUnit[] {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  return reachableFrom(project, [cls], new Set(), { literals });
}

export function namedBy(project: OpenedProject, root: string): SourceUnit[] {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  return [...new Set([cls, ...[...identifiersOf(cls)].flatMap((id) => classesNamed(project, id))])];
}

function objectOfTrigger(t: SourceTrigger): string {
  const sobject = t.decl?.sobject ?? /\btrigger\s+\w+\s+on\s+([\w.]+)/i.exec(t.source)?.[1] ?? '';
  return sobject.toLowerCase().replace(/^schema\./, '');
}

function namesOfTriggerObject(project: OpenedProject, t: SourceTrigger): string[] {
  return spellingsWithin(t.namespace ?? project.namespace, objectOfTrigger(t)).map((name) => name.toLowerCase());
}

export function namesUnit(project: OpenedProject, root: string, unit: SourceUnit): boolean {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  if (cls === unit) return true;
  const ids = identifiersOf(cls);
  const quoted = quotedWords(cls.source);
  if (unit.kind === 'trigger') {
    return namesOfTriggerObject(project, unit).some((name) => ids.has(name) || quoted.has(name));
  }
  const name = unit.name.toLowerCase();
  return (ids.has(name) || quoted.has(name)) && classesNamed(project, name).includes(unit);
}

export function reachableFromScript(project: OpenedProject, source: string): SourceUnit[] {
  const ids = identifiers(source);
  return reachableFrom(project, [...ids].flatMap((id) => classesNamed(project, id)), ids);
}

export function unitsWhenNeeded(project: OpenedProject): LaterUnits {
  return {
    classNamed(name) {
      const parts = name.toLowerCase().split('.');
      const found = [parts.length, 2, 1].map((n) => project.classes.get(parts.slice(0, n).join('.'))).find((c) => c);
      return found ? reachableFrom(project, [found], new Set(), { triggers: false }) : [];
    },
    triggersOn(sobject) {
      const on = sobject.toLowerCase();
      const triggers = project.triggers.filter((t) => namesOfTriggerObject(project, t).includes(on));
      return triggers.length ? reachableFrom(project, triggers, new Set(), { triggers: false }) : [];
    },
  };
}

interface Names {
  has(name: string): boolean;
}

const unitIdentifiers = new WeakMap<SourceUnit, Set<string>>();

function identifiersOf(unit: SourceUnit): Set<string> {
  let ids = unitIdentifiers.get(unit);
  if (!ids) unitIdentifiers.set(unit, (ids = new Set([...identifiers(unit.source), ...classesInTestFor(unit.source)])));
  return ids;
}

const neighbours = new WeakMap<OpenedProject, Map<SourceUnit, SourceClass[]>>();

function neighboursOf(project: OpenedProject, unit: SourceUnit): SourceClass[] {
  let known = neighbours.get(project);
  if (!known) neighbours.set(project, (known = new Map()));
  let next = known.get(unit);
  if (!next) known.set(unit, (next = [...identifiersOf(unit)].flatMap((id) => classesNamed(project, id)).filter((c) => c !== unit)));
  return next;
}

function namedOutsideCode(project: OpenedProject, names: Names): SourceClass[] {
  const called = (node: XmlNode): SourceClass[] => {
    const text = (name: string) => node.children.find((c) => c.name === name)?.text.trim();
    const action = node.name === 'actionCalls' && text('actionType') === 'apex' ? text('actionName')?.toLowerCase() : undefined;
    const cls = action && (project.classes.get(action) ?? project.classes.get(action.replace('__', '.')));
    return [...(cls ? [cls] : []), ...node.children.flatMap(called)];
  };
  const flows = [...project.flows.values()].filter(({ start }) => !start.object || names.has(start.object.toLowerCase()));
  const records = names.has('forname') ? project.sources.flatMap(({ tree }) => [...customMetadataUnder(tree).values()].flat()) : [];
  const words = records.flatMap((r) => Object.values(r).flatMap((v) => (typeof v === 'string' ? (v.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []) : [])));
  return [...flows.flatMap(({ node }) => called(node)), ...words.flatMap((w) => classesNamed(project, w.toLowerCase()))];
}

function reachableFrom(project: OpenedProject, roots: SourceUnit[], rootIds: Set<string> = new Set(), { triggers = true, literals = false } = {}): SourceUnit[] {
  const seen = new Map<string, SourceUnit>();
  const mentioned: ReadonlySet<string>[] = [rootIds];
  const names: Names = { has: (name) => mentioned.some((words) => words.has(name)) };
  const queue: SourceUnit[] = [...roots];
  while (queue.length) {
    while (queue.length) {
      const unit = queue.pop()!;
      if (seen.has(unit.file)) continue;
      seen.set(unit.file, unit);
      mentioned.push(identifiersOf(unit));
      for (const next of neighboursOf(project, unit)) if (!seen.has(next.file)) queue.push(next);
      if (!literals) continue;
      const quoted = quotedWords(unit.source);
      mentioned.push(quoted);
      for (const word of quoted) queue.push(...classesNamed(project, word).filter((c) => !seen.has(c.file)));
    }
    if (triggers) queue.push(...project.triggers.filter((t) => !seen.has(t.file) && namesOfTriggerObject(project, t).some((name) => names.has(name))));
    if (literals) queue.push(...namedOutsideCode(project, names).filter((c) => !seen.has(c.file)));
  }
  return [...seen.values()];
}
