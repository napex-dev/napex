// Which of the preview's optional dependencies are not installed. Read before `@napex/preview` is loaded, which needs them all.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

/** The preview's own manifest: in a clone and in the packed package it is at the same place from here. */
const manifest = new URL('../../preview/package.json', import.meta.url);

/** The optional dependencies of the preview that Node would not find, by the names its manifest gives them. */
export function missingPreviewPackages(): string[] {
  const { optionalDependencies } = JSON.parse(readFileSync(manifest, 'utf8')) as { optionalDependencies: Record<string, string> };
  const { resolve } = createRequire(manifest);
  // The folders are looked in, as a package with `exports` may not resolve by its name.
  return Object.keys(optionalDependencies).filter((name) => !resolve.paths(name)!.some((folder) => existsSync(join(folder, name, 'package.json'))));
}
