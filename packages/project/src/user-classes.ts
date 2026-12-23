// The project's parsed classes as the checker's and the runtime's user classes.

import { allClasses, buildClass, type UserClass } from '@napex/types';
import type { Project, SourceClass } from './sources.ts';

/**
 * Every parsed class of the project as user classes, keyed as the runtime keys
 * them; a namespaced class also answers to "ns.Name". One object per source
 * class, so identity-based checks (subtypes) hold across keys.
 */
export function userClasses(project: Project): Map<string, UserClass> {
  const built = new Map<SourceClass, UserClass>();
  const out = new Map<string, UserClass>();
  for (const [key, c] of project.classes) {
    if (c.decl?.kind !== 'Class') continue;
    if (!built.has(c)) built.set(c, buildClass(c.decl, undefined, c.apiVersion, c.namespace));
    const prefix = key.includes('.') ? `${key.slice(0, key.indexOf('.'))}.` : '';
    for (const [k, cls] of allClasses(built.get(c)!)) out.set(prefix + k, cls);
  }
  return out;
}
