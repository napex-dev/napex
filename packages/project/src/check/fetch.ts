// What `napex check --fetch-missing` does: retrieves the metadata a check found missing from an org into source folders, behind a Retriever so tests never reach an org (docs/explanation/design/project.md).

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { diskTree, slashed } from '@napex/schema';
import { readSfdxProject, type OpenedProject, type ProjectFlags } from '../open/index.ts';
import { runSf, sfReason } from '@napex/real-org';
import { openAndCheck, packageXml, type CheckResult } from './check-project.ts';
import type { MissingItem } from './retrievable.ts';
import { isStubObjectFile } from './retrievable.ts';

export interface RetrievedFile {
  path: string;
  content: string;
}

export interface Retriever {
  retrieve(items: MissingItem[], apiVersion: string): Promise<RetrievedFile[]>;
}

export function sfRetriever(org?: string): Retriever {
  return {
    async retrieve(items, apiVersion) {
      const dir = mkdtempSync(join(tmpdir(), 'napex-fetch-'));
      try {
        writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src', default: true }], sourceApiVersion: apiVersion }));
        mkdirSync(join(dir, 'src'));
        writeFileSync(join(dir, 'package.xml'), packageXml(items, apiVersion));
        const args = ['project', 'retrieve', 'start', '--manifest', 'package.xml', '--json', ...(org ? ['--target-org', org] : [])];
        await runSf(args, { cwd: dir }).catch((err: Error) => {
          throw new Error(sfReason(err) ?? err.message);
        });
        return filesUnder(join(dir, 'src'));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

const slashedFrom = (from: string, to: string): string => slashed(relative(from, to));

export function filesUnder(root: string): RetrievedFile[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name))
    .map((file) => ({ path: slashedFrom(root, file), content: readFileSync(file, 'utf8') }));
}

export function defaultPackageDir(root: string): string {
  const dirs = readSfdxProject(root).packageDirectories;
  const dir = dirs.find((d) => d.default) ?? dirs[0];
  if (!dir) throw new Error('sfdx-project.json names no package directory');
  return resolve(root, dir.path);
}

export interface FetchResult {
  written: string[];
  merged: string[];
  skipped: string[];
  check: CheckResult;
  project: OpenedProject;
}

export interface FetchOptions {
  folder: string;
  flags: ProjectFlags;
  into: string;
  recursive: boolean;
  retriever: Retriever;
}

export async function fetchMissing(opts: FetchOptions): Promise<FetchResult> {
  mkdirSync(opts.into, { recursive: true });
  let flags = opts.flags;
  let { project, result: check } = openAndCheck(opts.folder, flags);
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
      const shown = slashedFrom(project.base, to);
      return shown.startsWith('..') || isAbsolute(shown) ? to : shown;
    };
    let changed = false;
    for (const f of files) {
      const roots = [opts.into, ...project.config.sources.map((s) => resolve(project.base, s.path))];
      if (f.path.endsWith('.labels-meta.xml')) {
        const ownRoots = [opts.into, ...project.config.sources.filter((s) => !s.namespace).map((s) => resolve(project.base, s.path))];
        const folder = splitLabelsFolderOf(ownRoots);
        if (folder) {
          for (const { name, content } of splitLabels(f.content, folder)) {
            if (project.labels.has(name.toLowerCase())) continue;
            const to = join(folder, `${name}.label-meta.xml`);
            writeFileSync(to, content);
            written.push(shownOf(to));
            changed = true;
          }
          continue;
        }
        const home = labelsFileOf(ownRoots) ?? join(opts.into, f.path);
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
      const taken = roots.map((r) => join(r, f.path)).find((p) => existsSync(p));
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

function labelsFileOf(roots: string[]): string | undefined {
  for (const root of roots) {
    const hit = diskTree(root).files('labels').find((f) => f.fileName.endsWith('.labels-meta.xml'));
    if (hit) return hit.path;
  }
  return undefined;
}

function splitLabelsFolderOf(roots: string[]): string | undefined {
  for (const root of roots) {
    const [first] = diskTree(root).files('label');
    if (first) return dirname(first.path);
  }
  return undefined;
}

const labelNameOf = (block: string): string | undefined => /<fullName>([\s\S]*?)<\/fullName>/.exec(block)?.[1]?.trim();

function splitLabels(retrieved: string, folder: string): { name: string; content: string }[] {
  const xmlns = basename(folder) === 'CustomLabels' ? ' xmlns="http://soap.sforce.com/2006/04/metadata"' : '';
  return [...retrieved.matchAll(/([ \t]*)<labels>([\s\S]*?)<\/labels>/g)].flatMap(([, indent, body]) => {
    const name = labelNameOf(body!);
    const content = `<?xml version="1.0" encoding="UTF-8"?>\n<CustomLabel${xmlns}>${body!.replaceAll(`\n${indent}`, '\n')}</CustomLabel>\n`;
    return name ? [{ name, content }] : [];
  });
}

function mergeLabels(existing: string, retrieved: string): string | null {
  const nameOf = (block: string) => labelNameOf(block)?.toLowerCase();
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
