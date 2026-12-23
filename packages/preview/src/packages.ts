// Where the installed packages the browser is served from are: the engine, the base components and the design systems.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

/** The folder of a package, resolved from `from`; undefined when it is not installed. */
export function packageDir(name: string, from?: string): string | undefined {
  const resolve = from ? createRequire(join(from, 'package.json')).resolve : require.resolve;
  try {
    return dirname(resolve(`${name}/package.json`));
  } catch {
    // A package with `exports` may hide package.json: look for the folder instead.
    for (const paths of resolve.paths(name) ?? []) if (existsSync(join(paths, name, 'package.json'))) return join(paths, name);
    return undefined;
  }
}

/** SLDS 2, which Napex does not install: the project's, else one beside Napex. */
export const slds2Dir = (project: string): string | undefined => packageDir('@salesforce-ux/design-system-2', project) ?? packageDir('@salesforce-ux/design-system-2');

export const baseDir = packageDir('lightning-base-components')!;

interface BaseManifest {
  version: string;
  lwc: { modules: { name?: string; path?: string }[] };
}

let manifest: { version: string; scoped: Map<string, string> } | undefined;

function base() {
  if (!manifest) {
    const json = JSON.parse(readFileSync(join(baseDir, 'package.json'), 'utf8')) as BaseManifest;
    manifest = { version: json.version, scoped: new Map(json.lwc.modules.flatMap((m) => (m.name && m.path ? [[m.name, join(baseDir, m.path)] as const] : []))) };
  }
  return manifest;
}

export const baseVersion = (): string => base().version;

/** The code the base components' package publishes for a scoped import (`@salesforce/label/...`, `assert`). */
export function published(specifier: string): string | undefined {
  const file = base().scoped.get(specifier);
  return file ? readFileSync(file, 'utf8') : undefined;
}
