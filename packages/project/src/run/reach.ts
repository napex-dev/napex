// Reachability: the classes and triggers that a test class or a script can reach, following the names its source mentions.

import { TestRunError, type LaterUnits } from '@napex/apex-interpreter';
import { customMetadataUnder, type XmlNode } from '@napex/schema';
import { codeOnly, withoutComments, type Project, type SourceClass, type SourceTrigger, type SourceUnit } from '../open/index.ts';

function identifiers(source: string): Set<string> {
  return new Set(codeOnly(source).match(/[A-Za-z_][A-Za-z0-9_]*/g)?.map((s) => s.toLowerCase()) ?? []);
}

const byBareName = new WeakMap<Project, Map<string, SourceClass[]>>();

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

function quotedWords(source: string): Set<string> {
  const strings = withoutComments(source).match(/'(?:\\.|[^'\\\n])*'/g) ?? [];
  return new Set(strings.flatMap((s) => s.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []).map((w) => w.toLowerCase()));
}

export function isTestClass(source: string): boolean {
  const code = codeOnly(source);
  const head = /\bclass\b/i.exec(code);
  return !!head && /@istest\b/i.test(code.slice(0, head.index));
}

export function reachable(project: Project, root: string, { literals = false } = {}): SourceUnit[] {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  return reachableFrom(project, [cls], new Set(), { literals });
}

export function namedBy(project: Project, root: string): SourceUnit[] {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  return [...new Set([cls, ...[...identifiersOf(cls)].flatMap((id) => classesNamed(project, id))])];
}

function objectOfTrigger(t: SourceTrigger): string {
  const sobject = t.decl?.sobject ?? /\btrigger\s+\w+\s+on\s+([\w.]+)/i.exec(t.source)?.[1] ?? '';
  return sobject.toLowerCase().replace(/^schema\./, '');
}

export function namesUnit(project: Project, root: string, unit: SourceUnit): boolean {
  const cls = project.classes.get(root.toLowerCase());
  if (!cls) throw new TestRunError(`no class ${root} in the project`);
  if (cls === unit) return true;
  const ids = identifiersOf(cls);
  const quoted = quotedWords(cls.source);
  if (unit.kind === 'trigger') {
    const sobject = objectOfTrigger(unit);
    return ids.has(sobject) || quoted.has(sobject);
  }
  const name = unit.name.toLowerCase();
  return (ids.has(name) || quoted.has(name)) && classesNamed(project, name).includes(unit);
}

export function reachableFromScript(project: Project, source: string): SourceUnit[] {
  const ids = identifiers(source);
  return reachableFrom(project, [...ids].flatMap((id) => classesNamed(project, id)), ids);
}

export function unitsWhenNeeded(project: Project): LaterUnits {
  return {
    classNamed(name) {
      const parts = name.toLowerCase().split('.');
      const found = [parts.length, 2, 1].map((n) => project.classes.get(parts.slice(0, n).join('.'))).find((c) => c);
      return found ? reachableFrom(project, [found], new Set(), { triggers: false }) : [];
    },
    triggersOn(sobject) {
      const on = sobject.toLowerCase();
      const triggers = project.triggers.filter((t) => objectOfTrigger(t) === on || `${t.namespace}__${objectOfTrigger(t)}`.toLowerCase() === on);
      return triggers.length ? reachableFrom(project, triggers, new Set(), { triggers: false }) : [];
    },
  };
}

const unitIdentifiers = new WeakMap<SourceUnit, Set<string>>();

function identifiersOf(unit: SourceUnit): Set<string> {
  let ids = unitIdentifiers.get(unit);
  if (!ids) unitIdentifiers.set(unit, (ids = identifiers(unit.source)));
  return ids;
}

function namedOutsideCode(project: Project, names: ReadonlySet<string>): SourceClass[] {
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

function reachableFrom(project: Project, roots: SourceUnit[], rootIds: Set<string> = new Set(), { triggers = true, literals = false } = {}): SourceUnit[] {
  const seen = new Map<string, SourceUnit>();
  const names = new Set(rootIds);
  const queue: SourceUnit[] = [...roots];
  while (queue.length) {
    while (queue.length) {
      const unit = queue.pop()!;
      if (seen.has(unit.file)) continue;
      seen.set(unit.file, unit);
      for (const id of identifiersOf(unit)) {
        names.add(id);
        for (const next of classesNamed(project, id)) if (!seen.has(next.file)) queue.push(next);
      }
      if (!literals) continue;
      for (const word of quotedWords(unit.source)) {
        names.add(word);
        queue.push(...classesNamed(project, word).filter((c) => !seen.has(c.file)));
      }
    }
    if (triggers) queue.push(...project.triggers.filter((t) => !seen.has(t.file) && names.has(objectOfTrigger(t))));
    if (literals) queue.push(...namedOutsideCode(project, names).filter((c) => !seen.has(c.file)));
  }
  return [...seen.values()];
}
