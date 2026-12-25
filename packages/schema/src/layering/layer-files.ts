// Which file of a component in several source folders the org holds (docs/explanation/design/project.md), and what a folder may name of another folder's.

import type { PicklistEntry } from '../format.ts';
import { picklistValue } from '../source/source-objects.ts';
import { emailTemplatePaths } from '../automation/email-alerts.ts';
import type { SourceFile, SourceKind, SourceTree } from '../source/source-tree.ts';
import { childrenNamed } from '../source/xml.ts';

export interface SourceFolder {
  tree: SourceTree;
  namespace?: string;
}

export interface LayeredFile {
  file: SourceFile;
  kind: SourceKind;
  namespace: string | null;
}

export const NAMESPACED: ReadonlySet<SourceKind> = new Set<SourceKind>(['permissionSet', 'mutingPermissionSet', 'permissionSetGroup', 'customPermission', 'emailTemplate', 'emailFolder', 'staticResource']);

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

export interface AcrossFolders {
  valueSets: ReadonlyMap<string, PicklistEntry[]>;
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

export function valueSetsSeenBy({ valueSets }: AcrossFolders, namespace = ''): Map<string, PicklistEntry[]> {
  const out = new Map<string, PicklistEntry[]>();
  for (const from of ['', namespace]) {
    for (const [key, values] of valueSets) if (key.startsWith(`${from}:`)) out.set(key.slice(from.length + 1), values);
  }
  return out;
}
