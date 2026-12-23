// What code in a package sees by a bare name: its own classes and labels before the project's and other packages' of that name (the namespace's own members, docs/explanation/design/project.md).

import type { UserClass } from './classes.ts';

/** The namespace of the package whose code `from` is: that of its outermost class. */
export function namespaceOf(from: UserClass | undefined): string | undefined {
  let c = from;
  while (c?.outer) c = c.outer;
  return c?.namespace;
}

/**
 * A class of `loaded` by name, as seen from code in `from`: a package's own class of that name first (`lib.Name`), then the plain name,
 * which the project's class of it holds when both have one. Outside a package only the plain name is seen, so `lib.Name` is the way in.
 */
export function loadedClass<T>(loaded: ReadonlyMap<string, T>, key: string, from: UserClass | undefined): T | undefined {
  const ns = namespaceOf(from);
  return (ns ? loaded.get(`${ns}.${key}`.toLowerCase()) : undefined) ?? loaded.get(key);
}

/** The key of a custom label as seen from code in `from`: a package's own label of the name (`lib.Name`) when it has one, else the name as written. */
export function labelKey(labels: ReadonlyMap<string, string>, name: string, from: UserClass | undefined): string {
  const ns = namespaceOf(from);
  const own = ns && `${ns}.${name}`.toLowerCase();
  return own && labels.has(own) ? own : name.toLowerCase();
}
