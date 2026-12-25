// One check of a project: what it finds, what it fetched of the missing metadata and the manifest it left (docs/explanation/design/project.md).
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { FlagError, type ProjectFlags } from '../open/index.ts';
import { openAndCheck, packageXml, writtenByCheck, type CheckResult } from './check-project.ts';
import type { MissingItem } from './retrievable.ts';
import { defaultPackageDir, fetchMissing, type Retriever } from './fetch.ts';

export interface CheckRequest {
  folder: string;
  flags?: ProjectFlags;
  fetch?: { into?: string; recursive?: boolean; retriever: Retriever };
  packageXml?: string;
}

export interface CheckReport extends CheckResult {
  warnings: string[];
  written?: string[];
  merged?: string[];
  skipped?: string[];
  packageXml?: { file: string; action: 'written' | 'removed' };
}

export async function checkProject({ folder, flags = {}, fetch, packageXml: manifest }: CheckRequest): Promise<CheckReport> {
  if (manifest) refuseForeignFile(folder, manifest);
  let { project, result } = openAndCheck(folder, flags);
  let fetched: Pick<CheckReport, 'written' | 'merged' | 'skipped'> | undefined;
  if (fetch) {
    fetched = { written: [], merged: [], skipped: [] };
    if (result.missing.length) {
      const into = fetch.into ? resolve(folder, fetch.into) : defaultPackageDir(project.base);
      const { written, merged, skipped, ...after } = await fetchMissing({ folder, flags, into, recursive: !!fetch.recursive, retriever: fetch.retriever });
      fetched = { written, merged, skipped };
      ({ check: result, project } = after);
    }
  }
  const left = manifest ? writeManifest(folder, manifest, result.missing, project.apiVersion) : undefined;
  return { ...result, warnings: project.notes, ...fetched, ...(left && { packageXml: left }) };
}

function refuseForeignFile(folder: string, named: string): void {
  const file = resolve(folder, named);
  if (!existsSync(file) || (statSync(file).isFile() && writtenByCheck(readFileSync(file, 'utf8')))) return;
  throw new FlagError(`--package-xml: ${named} was not written by napex check, so it is neither overwritten nor removed: name another file`);
}

function writeManifest(folder: string, named: string, missing: MissingItem[], apiVersion: string): CheckReport['packageXml'] {
  const file = resolve(folder, named);
  if (missing.length) {
    writeFileSync(file, packageXml(missing, apiVersion));
    return { file: named, action: 'written' };
  }
  if (!existsSync(file)) return undefined;
  rmSync(file);
  return { file: named, action: 'removed' };
}
