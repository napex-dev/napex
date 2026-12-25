// The profile the org holds of the files of one name in several source folders: a profile deploy merges, so of each entry the file deployed last says (docs/explanation/design/project.md).

import type { SourceFolder } from './layer-files.ts';
import { unmanagedTokens } from './namespace.ts';
import type { SourceFile, SourceKind } from '../source/source-tree.ts';
import { childEntries, childText, parseXml, type XmlNode } from '../source/xml.ts';

export interface LayeredProfile {
  name: string;
  entries(block: string, key: string): Record<string, string>[];
  value(tag: string): string | undefined;
}

function profileOf(name: string, files: readonly SourceFile[]): LayeredProfile {
  let read: XmlNode[] | undefined;
  const roots = () => (read ??= files.map((f) => parseXml(unmanagedTokens(f.text()), f.path)));
  return {
    name,
    entries(block, key) {
      const out = new Map<string, Record<string, string>>();
      for (const root of roots()) {
        for (const entry of childEntries(root, block)) {
          const id = (entry[key] ?? '').toLowerCase();
          out.delete(id);
          out.set(id, entry);
        }
      }
      return [...out.values()];
    },
    value(tag) {
      return roots().reduce<string | undefined>((found, root) => childText(root, tag)?.trim() ?? found, undefined);
    },
  };
}

export function layerProfiles(folders: readonly SourceFolder[], kinds: readonly SourceKind[] = ['profile']): LayeredProfile[] {
  const profiles = new Map<string, { name: string; library: SourceFile[]; own: SourceFile[] }>();
  for (const { tree, namespace } of folders) {
    for (const file of kinds.flatMap((kind) => tree.files(kind)).sort((a, b) => (a.path < b.path ? -1 : 1))) {
      const name = decodeURIComponent(file.name);
      let held = profiles.get(name.toLowerCase());
      if (!held) profiles.set(name.toLowerCase(), (held = { name, library: [], own: [] }));
      (namespace ? held.library : held.own).push(file);
    }
  }
  return [...profiles.values()].map(({ name, library, own }) => profileOf(name, [...library, ...own]));
}

const PROFILE_NAMES: Readonly<Record<string, string>> = { Admin: 'System Administrator', Standard: 'Standard User' };

export const profileNameOf = (file: string): string => PROFILE_NAMES[file] ?? file;
