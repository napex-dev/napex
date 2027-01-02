// The managed packages of a project: the signatures files of `--package`, their stubs and their Apex fakes (docs/explanation/design/project.md).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { packageStub, type PackageSignatures } from '@napex/apex-classes';
import type { NativeClasses } from '@napex/apex-model';
import { FlagError } from './flag-error.ts';
import { expand, type ManagedPackage, type Project, type SourceClass } from './source/sources.ts';

export function readSignatures(file: string, base: string): PackageSignatures {
  let read: Partial<PackageSignatures> | null;
  try {
    read = JSON.parse(readFileSync(expand(file, base), 'utf8')) as Partial<PackageSignatures> | null;
  } catch (err) {
    throw new FlagError(`cannot read the package signatures ${file}: ${(err as Error).message}`);
  }
  if (typeof read?.namespace !== 'string' || !Array.isArray(read.classes)) throw new FlagError(`${file} is not a package signatures file (napex package add --output writes one)`);
  return read as PackageSignatures;
}

const namesUnder = (prefix: string, classes: PackageSignatures['classes']): string[] => classes.flatMap((c) => [`${prefix}.${c.name}`.toLowerCase(), ...namesUnder(`${prefix}.${c.name}`, c.inner)]);

export const signedClasses = ({ namespace, classes }: PackageSignatures): ReadonlySet<string> => new Set(namesUnder(namespace, classes));

export function packageFlags(files: string[], fakes?: string): ManagedPackage[] {
  if (fakes && !statSync(expand(fakes, process.cwd()), { throwIfNoEntry: false })?.isDirectory()) throw new FlagError(`no such folder: ${fakes}`);
  return files.map((file) => {
    const sigs = readSignatures(file, process.cwd());
    const fake = fakes ? join(expand(fakes, process.cwd()), sigs.namespace) : undefined;
    return { namespace: sigs.namespace, signatures: file, ...(fake && existsSync(fake) ? { fake } : {}) };
  });
}

export function packageStubs(project: Project): NativeClasses[] {
  return (project.config.packages ?? []).map((p) => {
    const sigs = readSignatures(p.signatures, project.base);
    if (sigs.namespace.toLowerCase() !== p.namespace.toLowerCase()) {
      throw new Error(`${p.signatures} holds signatures for ${sigs.namespace}, not ${p.namespace}`);
    }
    return packageStub(sigs);
  });
}

export function fakeClasses(project: Project): SourceClass[] {
  const namespaces = new Set((project.config.packages ?? []).filter((p) => p.fake).map((p) => p.namespace.toLowerCase()));
  return [...new Set(project.classes.values())].filter((c) => c.namespace && namespaces.has(c.namespace.toLowerCase()));
}
