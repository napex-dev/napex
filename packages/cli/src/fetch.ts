// What `napex check --fetch-missing` does: retrieves the metadata a check found missing from an org into source folders, behind a Retriever so tests never reach an org (docs/explanation/design/project.md).

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { diskTree } from '@napex/mirror';
import type { OpenedProject, ProjectFlags } from '@napex/project';
import { runSf, sfReason } from '@napex/sf';
import { openAndCheck, packageXml, type CheckResult, type MissingItem } from './check.ts';
import { isStubObjectFile } from './retrievable.ts';
import { shownPath } from './shownpath.ts';

/** One retrieved file, with its path inside a package directory (`main/default/flows/Ship.flow-meta.xml`). */
export interface RetrievedFile {
  path: string;
  content: string;
}

/** Gets metadata out of an org. An item the org does not have yields no file. */
export interface Retriever {
  retrieve(items: MissingItem[], apiVersion: string): Promise<RetrievedFile[]>;
}

/** The retriever of a real org: `sf project retrieve start` with a package.xml in a throwaway project, which is removed afterwards. `org` is the CLI's default org when not named. */
export function sfRetriever(org?: string): Retriever {
  return {
    async retrieve(items, apiVersion) {
      const env = { ...process.env, SF_SKIP_NEW_VERSION_CHECK: 'true', SF_DISABLE_TELEMETRY: 'true' };
      const dir = mkdtempSync(join(tmpdir(), 'napex-fetch-'));
      try {
        writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src', default: true }], sourceApiVersion: apiVersion }));
        mkdirSync(join(dir, 'src'));
        writeFileSync(join(dir, 'package.xml'), packageXml(items, apiVersion));
        const args = ['project', 'retrieve', 'start', '--manifest', 'package.xml', '--json', ...(org ? ['--target-org', org] : [])];
        await runSf(args, { env, cwd: dir }).catch((err: Error) => {
          throw new Error(sfReason(err) ?? err.message);
        });
        return filesUnder(join(dir, 'src'));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

/** Every file under `root`, with its path relative to it. */
export function filesUnder(root: string): RetrievedFile[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name))
    .map((file) => ({ path: shownPath(root, file), content: readFileSync(file, 'utf8') }));
}

/** The folder retrieved files go to when none is named: the project's default package directory, else its first. Absolute. */
export function defaultPackageDir(root: string): string {
  const sfdx = JSON.parse(readFileSync(join(root, 'sfdx-project.json'), 'utf8')) as { packageDirectories?: { path: string; default?: boolean }[] };
  const dirs = sfdx.packageDirectories ?? [];
  const dir = dirs.find((d) => d.default) ?? dirs[0];
  if (!dir) throw new Error('sfdx-project.json names no package directory');
  return resolve(root, dir.path);
}

export interface FetchResult {
  /** The files written, relative to the project root when inside it. */
  written: string[];
  /** Existing labels files that gained the retrieved labels they lacked. */
  merged: string[];
  /** Existing files kept as they are; the retrieved file of the same path was not written. */
  skipped: string[];
  /** The last check, after the fetch. */
  check: CheckResult;
  project: OpenedProject;
}

export interface FetchOptions {
  folder: string;
  flags: ProjectFlags;
  /** Where retrieved files go; absolute. */
  into: string;
  recursive: boolean;
  retriever: Retriever;
}

/** Checks, retrieves what is missing into `into` (never replacing an existing file; labels are merged into the project's labels file), and checks again; with `recursive`, repeats until nothing missing is left or nothing new comes. */
export async function fetchMissing(opts: FetchOptions): Promise<FetchResult> {
  mkdirSync(opts.into, { recursive: true });
  let flags = opts.flags;
  let { project, result: check } = openAndCheck(opts.folder, flags);
  // The folder retrieved files go to is a source folder from here on, so what lands in it is read by the next check.
  if (!project.config.sources.some((s) => isInside(resolve(project.base, s.path), opts.into))) {
    flags = { ...flags, sources: [...(flags.sources ?? []), { path: opts.into }] };
    ({ project, result: check } = openAndCheck(opts.folder, flags));
  }
  const open = () => openAndCheck(opts.folder, flags);
  const written: string[] = [];
  const mergedFiles: string[] = [];
  const skipped: string[] = [];
  const asked = new Set<string>();
  while (check.missing.length) {
    const items = check.missing.filter((m) => !asked.has(`${m.kind}:${m.name}`));
    if (!items.length) break;
    for (const m of items) asked.add(`${m.kind}:${m.name}`);
    const files = await opts.retriever.retrieve(items, project.apiVersion);
    const shownOf = (to: string) => {
      const shown = shownPath(project.base, to);
      return shown.startsWith('..') || isAbsolute(shown) ? to : shown;
    };
    let changed = false;
    for (const f of files) {
      const roots = [opts.into, ...project.config.sources.map((s) => resolve(project.base, s.path))];
      if (f.path.endsWith('.labels-meta.xml')) {
        const home = labelsFileOf(roots) ?? join(opts.into, f.path);
        if (existsSync(home)) {
          const merged = mergeLabels(readFileSync(home, 'utf8'), f.content);
          if (merged !== null) {
            writeFileSync(home, merged);
            mergedFiles.push(shownOf(home));
            changed = true;
          } else skipped.push(shownOf(home));
          continue;
        }
      }
      // A retrieved file never replaces one the project has, in any of its source folders.
      const taken = roots.map((r) => join(r, f.path)).find((p) => existsSync(p));
      // An object file that says nothing of its object, as a retrieve of its fields writes, has nothing to lose to the object's own.
      const fills = !!taken && f.path.endsWith('.object-meta.xml') && isStubObjectFile(readFileSync(taken, 'utf8')) && !isStubObjectFile(f.content);
      if (taken && !fills) {
        skipped.push(shownOf(taken));
        continue;
      }
      const to = taken ?? join(opts.into, f.path);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, f.content);
      written.push(shownOf(to));
      changed = true;
    }
    ({ project, result: check } = open());
    if (!opts.recursive || !changed) break;
  }
  return { written, merged: mergedFiles, skipped, check, project };
}

/** The first `*.labels-meta.xml` under the folders: the file the project keeps its labels in. */
function labelsFileOf(roots: string[]): string | undefined {
  for (const root of roots) {
    const hit = diskTree(root).files('labels').find((f) => f.fileName.endsWith('.labels-meta.xml'));
    if (hit) return hit.path;
  }
  return undefined;
}

/** The existing CustomLabels XML with the retrieved `<labels>` entries it lacks appended (existing entries win); null when there is nothing to add. */
function mergeLabels(existing: string, retrieved: string): string | null {
  const nameOf = (block: string) => /<fullName>([\s\S]*?)<\/fullName>/.exec(block)?.[1]?.trim().toLowerCase();
  const have = new Set([...existing.matchAll(/<labels>[\s\S]*?<\/labels>/g)].map((m) => nameOf(m[0])));
  const added = [...retrieved.matchAll(/^([ \t]*)<labels>[\s\S]*?<\/labels>/gm)].filter((m) => !have.has(nameOf(m[0])));
  const close = existing.lastIndexOf('</CustomLabels>');
  if (!added.length || close < 0) return null;
  const eol = existing.includes('\r\n') ? '\r\n' : '\n';
  const lineStart = existing.lastIndexOf('\n', close) + 1;
  const at = existing.slice(lineStart, close).trim() === '' ? lineStart : close;
  const body = added.map((m) => m[0].replace(/\r?\n/g, eol) + eol).join('');
  return existing.slice(0, at) + (at === close && !/\n$/.test(existing.slice(0, at)) ? eol : '') + body + existing.slice(at);
}

function isInside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}
