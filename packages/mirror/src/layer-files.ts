// Which file of a component in several source folders the org holds (docs/explanation/design/project.md), and what a folder may name of another folder's.

import type { PicklistEntry } from './format.ts';
import { picklistValue } from './source-objects.ts';
import { emailTemplatePaths } from './email-alerts.ts';
import type { SourceFile, SourceKind, SourceTree } from './source-tree.ts';
import { childrenNamed } from './xml.ts';

/** A source folder, with the namespace of a library installed under one. */
export interface SourceFolder {
  tree: SourceTree;
  namespace?: string;
}

export interface LayeredFile {
  file: SourceFile;
  kind: SourceKind;
  namespace: string | null;
}

/** The kinds whose components a namespace tells apart: a library's and the project's of one name are two. The org names the others (a profile, a role, a group, a site) without one. */
export const NAMESPACED: ReadonlySet<SourceKind> = new Set<SourceKind>(['permissionSet', 'mutingPermissionSet', 'permissionSetGroup', 'customPermission', 'emailTemplate', 'emailFolder', 'staticResource']);

/**
 * The files of these kinds as deploying the folders in this order leaves them: of a component in two folders the later one's, in the
 * place of the first. A library's never replaces the project's. Within one folder the first in path order counts.
 */
export function layerFiles(folders: readonly SourceFolder[], kinds: readonly SourceKind[]): LayeredFile[] {
  const out = new Map<string, LayeredFile>();
  for (const { tree, namespace = null } of folders) {
    const inFolder = new Set<string>();
    for (const found of kinds.flatMap((kind) => tree.files(kind).map((file): LayeredFile => ({ file, kind, namespace }))).sort((a, b) => (a.file.path < b.file.path ? -1 : 1))) {
      const key = `${found.kind}\n${NAMESPACED.has(found.kind) ? (namespace ?? '') : ''}\n${decodeURIComponent(found.file.name).toLowerCase()}`;
      if (inFolder.has(key)) continue;
      inFolder.add(key);
      const held = out.get(key);
      if (!held || namespace === null || held.namespace !== null) out.set(key, found);
    }
  }
  return [...out.values()];
}

/** What the files of one folder may name of any folder's: global value sets and email templates, each under the namespace of its folder ('' for the project's). */
export interface AcrossFolders {
  /** By `<namespace>:<name>`, the later folder's set winning. */
  valueSets: ReadonlyMap<string, PicklistEntry[]>;
  /** `<namespace>:<path below email/>`. */
  emailTemplates: ReadonlySet<string>;
}

export function acrossFolders(folders: readonly SourceFolder[]): AcrossFolders {
  const valueSets = new Map<string, PicklistEntry[]>();
  const emailTemplates = new Set<string>();
  for (const { tree, namespace = '' } of folders) {
    for (const file of tree.files('globalValueSet')) valueSets.set(`${namespace}:${file.name}`, childrenNamed(file.xml(), 'customValue').map((v) => picklistValue(v)));
    for (const path of emailTemplatePaths(tree)) emailTemplates.add(`${namespace}:${path}`);
  }
  return { valueSets, emailTemplates };
}

/** The value sets a folder of this namespace names bare: its own, else the project's. */
export function valueSetsSeenBy({ valueSets }: AcrossFolders, namespace = ''): Map<string, PicklistEntry[]> {
  const out = new Map<string, PicklistEntry[]>();
  for (const from of ['', namespace]) {
    for (const [key, values] of valueSets) if (key.startsWith(`${from}:`)) out.set(key.slice(from.length + 1), values);
  }
  return out;
}
