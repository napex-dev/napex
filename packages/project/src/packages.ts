// The managed packages of a project: the signatures files of `--package`, their stubs and their Apex fakes (docs/explanation/design/project.md).

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stubPlugin, type PackageSignatures } from '@napex/managed';
import type { Plugin } from '@napex/plugin-api';
import { expand, type ManagedPackage, type Project, type SourceClass } from './sources.ts';

/** The signatures a `--package` file holds; `base` is what a relative or `~/` path is against. Throws, naming the file, when it cannot be read. */
export function readSignatures(file: string, base: string): PackageSignatures {
  try {
    return JSON.parse(readFileSync(expand(file, base), 'utf8')) as PackageSignatures;
  } catch (err) {
    throw new Error(`cannot read the package signatures ${file}: ${(err as Error).message}`);
  }
}

/**
 * The managed packages named by `--package` signature files, each with its fake folder `<fakes>/<namespace>` when that
 * exists (docs/explanation/design/project.md). Throws, naming the file, when one cannot be read.
 */
export function packageFlags(files: string[], fakes?: string): ManagedPackage[] {
  return files.map((file) => {
    const sigs = readSignatures(file, process.cwd());
    const fake = fakes ? join(expand(fakes, process.cwd()), sigs.namespace) : undefined;
    return { namespace: sigs.namespace, signatures: file, ...(fake && existsSync(fake) ? { fake } : {}) };
  });
}

/** The package stubs of the project's managed packages, one plugin each. */
export function stubPlugins(project: Project): Plugin[] {
  return (project.config.packages ?? []).map((p) => {
    const sigs = readSignatures(p.signatures, project.base);
    if (sigs.namespace.toLowerCase() !== p.namespace.toLowerCase()) {
      throw new Error(`${p.signatures} holds signatures for ${sigs.namespace}, not ${p.namespace}`);
    }
    return stubPlugin(sigs);
  });
}

/** Every class of the project's fakes (docs/explanation/design/project.md). */
export function fakeClasses(project: Project): SourceClass[] {
  const namespaces = new Set((project.config.packages ?? []).filter((p) => p.fake).map((p) => p.namespace.toLowerCase()));
  return [...new Set(project.classes.values())].filter((c) => c.namespace && namespaces.has(c.namespace.toLowerCase()));
}
