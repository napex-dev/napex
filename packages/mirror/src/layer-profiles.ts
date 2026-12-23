// The profile the org holds of the files of one name in several source folders: a profile deploy merges, so of each entry the file deployed last says (docs/explanation/design/project.md).

import type { SourceFolder } from './layer-files.ts';
import { unmanagedTokens } from './namespace.ts';
import type { SourceFile, SourceKind } from './source-tree.ts';

export interface LayeredProfile {
  /** The metadata name. */
  name: string;
  /** The `<block>` elements, each as its child values, one per value of `key`: a later file's replaces the whole element. In the order they were last written. */
  entries(block: string, key: string): Record<string, string>[];
  /** The value of an element the profile has one of, such as `userLicense`, from the last file that gives it. */
  value(tag: string): string | undefined;
}

/** Profiles are large: a regex over the text reads the blocks faster than a parse of the whole file. */
function profileOf(name: string, files: readonly SourceFile[]): LayeredProfile {
  let read: string[] | undefined;
  const texts = () => (read ??= files.map((f) => unmanagedTokens(f.text())));
  return {
    name,
    entries(block, key) {
      const out = new Map<string, Record<string, string>>();
      const blocks = new RegExp(`<${block}>([\\s\\S]*?)</${block}>`, 'g');
      for (const text of texts()) {
        for (const m of text.matchAll(blocks)) {
          const entry = Object.fromEntries([...m[1]!.matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map((c) => [c[1]!, c[2]!.trim()]));
          const id = (entry[key] ?? '').toLowerCase();
          out.delete(id);
          out.set(id, entry);
        }
      }
      return [...out.values()];
    },
    value(tag) {
      const element = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`);
      return texts().reduce<string | undefined>((found, text) => element.exec(text)?.[1]?.trim() ?? found, undefined);
    },
  };
}

/**
 * The profiles of these folders deployed in this order, in the order their names first appear. A library's files go in before the
 * project's, so that a library adds to the project's profile and never replaces what it says; files of one folder go in path order.
 */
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
