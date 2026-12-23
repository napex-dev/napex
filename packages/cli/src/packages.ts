// Managed packages: `package add --output` writes signatures to a named file, `fake` writes into the fakes folder of the project flags (docs/explanation/design/project.md).

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fakeSource, type PackageSignatures } from '@napex/managed';
import { readSignatures } from '@napex/project';

/** Reads a package's signatures with `pull` (the org read; a fake in tests) and writes them to `output`. */
export async function writeSignatures(pull: (org: string, namespace: string) => Promise<PackageSignatures>, org: string, namespace: string, output: string): Promise<{ sigs: PackageSignatures; file: string }> {
  const sigs = await pull(org, namespace);
  const file = resolve(output);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(sigs, null, 2)}\n`);
  return { sigs, file };
}

/**
 * Writes the fake of `<Namespace>.<Class>` into `<fakes>/<Namespace>/<Class>.cls`, from the signatures among the
 * `--package` files. Refuses to overwrite a file unless `force`.
 */
export function writeFake(packages: string[], fakes: string, target: string, methods: string[] | undefined, force: boolean): string {
  const dot = target.indexOf('.');
  const [namespace, className] = [target.slice(0, dot), target.slice(dot + 1)];
  const all = packages.map((p) => readSignatures(p, process.cwd()));
  const sigs = all.find((s) => s.namespace.toLowerCase() === namespace.toLowerCase());
  if (!sigs) throw new Error(`no --package file for ${namespace}. Write one: napex package add ${namespace} --target-org <org-alias> --output <file>`);
  const source = fakeSource(sigs, className, methods);
  const name = sigs.classes.find((c) => c.name.toLowerCase() === className.toLowerCase())!.name;
  const file = join(fakes, sigs.namespace, `${name}.cls`);
  if (existsSync(file) && !force) throw new Error(`${file} exists; edit it, or pass --force to write it again`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, source);
  return file;
}
