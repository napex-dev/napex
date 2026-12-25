// Which of the preview's optional dependencies are not installed. Read before `@napex/lightning-preview` is loaded, which needs them all.

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const manifest = new URL('../../../../lightning/preview/package.json', import.meta.url);

export function missingPreviewPackages(): string[] {
  const { optionalDependencies } = JSON.parse(readFileSync(manifest, 'utf8')) as { optionalDependencies: Record<string, string> };
  const { resolve } = createRequire(manifest);
  return Object.keys(optionalDependencies).filter((name) => !resolve.paths(name)!.some((folder) => existsSync(join(folder, name, 'package.json'))));
}
