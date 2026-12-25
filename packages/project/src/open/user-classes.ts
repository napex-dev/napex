// The project's parsed classes as the checker's and the runtime's user classes.

import { allClasses, buildClass, type NativeName, type UserClass } from '@napex/apex-type-checker';
import type { Project, SourceClass } from './source/sources.ts';

export function userClasses(project: Project, nativeName?: NativeName): Map<string, UserClass> {
  const built = new Map<SourceClass, UserClass>();
  const out = new Map<string, UserClass>();
  for (const [key, c] of project.classes) {
    if (c.decl?.kind !== 'Class') continue;
    if (!built.has(c)) built.set(c, buildClass(c.decl, undefined, c.apiVersion, c.namespace, nativeName));
    const prefix = key.includes('.') ? `${key.slice(0, key.indexOf('.'))}.` : '';
    for (const [k, cls] of allClasses(built.get(c)!)) out.set(prefix + k, cls);
  }
  return out;
}
