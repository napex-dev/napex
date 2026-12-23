// The classes of a project that can answer a preview's callouts: they implement HttpCalloutMock and can be made without arguments (docs/explanation/design/preview.md).

import type { ClassDecl, TypeRef } from '@napex/parser';
import type { Project } from './sources.ts';

/** `Outer.Inner` names, sorted. A test class's mock counts, a private inner one too. */
export function calloutMockClasses(project: Project): string[] {
  const all = new Map<string, { name: string; decl: ClassDecl }>();
  const walk = (name: string, decl: ClassDecl) => {
    all.set(name.toLowerCase(), { name, decl });
    for (const inner of decl.classes) walk(`${name}.${inner.name}`, inner);
  };
  // Parsing is the cost: only a source that could implement the interface, or extend a class that does.
  for (const cls of new Set(project.classes.values())) {
    if (!/HttpCalloutMock|\bextends\b/i.test(cls.source)) continue;
    const decl = cls.decl;
    if (decl && decl.kind === 'Class') walk(cls.namespace ? `${cls.namespace}.${cls.name}` : cls.name, decl);
  }

  const bare = (t: TypeRef) => t.name.toLowerCase().replace(/^system\./, '');
  const answers = (name: string, decl: ClassDecl, seen: Set<ClassDecl>): boolean => {
    if (decl.implements.some((i) => bare(i) === 'httpcalloutmock')) return true;
    if (!decl.extends || seen.has(decl)) return false;
    seen.add(decl);
    const base = bare(decl.extends);
    const found = all.get(`${name.split('.')[0]!.toLowerCase()}.${base}`) ?? all.get(base);
    return !!found && answers(found.name, found.decl, seen);
  };
  const makeable = (decl: ClassDecl) =>
    decl.typeKind === 'class' && !decl.modifiers.includes('abstract') && (!decl.constructors.length || decl.constructors.some((c) => !c.params.length && !c.modifiers.includes('private') && !c.modifiers.includes('protected')));

  return [...all.values()]
    .filter(({ name, decl }) => makeable(decl) && answers(name, decl, new Set()))
    .map((c) => c.name)
    .sort();
}
