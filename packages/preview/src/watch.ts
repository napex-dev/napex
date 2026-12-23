// Watches the source folders and reports the files whose content changed, a burst of saves at once.

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, watch, type Dirent, type FSWatcher } from 'node:fs';
import { join, sep } from 'node:path';

export interface Change {
  file: string;
  kind: 'added' | 'changed' | 'removed';
}

const IGNORED = /(^|[\\/])(\.|node_modules|__tests__)|~$|\.sw[a-z]$|\.tmp$/;

/** A folder may be renamed or removed between the event that named it and the read. */
const entriesOf = (dir: string): Dirent[] => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

export function watchSources(roots: readonly string[], changed: (changes: Change[]) => void, failed: (err: Error) => void = () => {}, settle = 40): () => void {
  const hashes = new Map<string, string>();
  const hashOf = (file: string): string | undefined => {
    try {
      return statSync(file).isFile() ? createHash('sha1').update(readFileSync(file)).digest('hex') : undefined;
    } catch {
      return undefined;
    }
  };
  // What is there now, so an event that changed nothing (a touch, a metadata write) is told from an edit.
  const scan = (dir: string) => {
    for (const e of entriesOf(dir)) {
      const path = join(dir, e.name);
      if (IGNORED.test(e.name)) continue;
      if (e.isDirectory()) scan(path);
      else hashes.set(path, hashOf(path)!);
    }
  };
  const isFolder = (path: string): boolean => {
    try {
      return statSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const pending = new Set<string>();
  let timer: NodeJS.Timeout | undefined;
  const flush = () => {
    const changes: Change[] = [];
    for (const path of pending) {
      // A folder that was moved in is reported by its own name only.
      if (isFolder(path)) {
        for (const e of entriesOf(path)) {
          if (!IGNORED.test(e.name) && !hashes.has(join(path, e.name))) pending.add(join(path, e.name));
        }
        continue;
      }
      const before = hashes.get(path);
      const now = hashOf(path);
      if (now === undefined) {
        // A file or a whole folder is gone.
        for (const held of [...hashes.keys()]) {
          if (held !== path && !held.startsWith(path + sep)) continue;
          hashes.delete(held);
          changes.push({ file: held, kind: 'removed' });
        }
      } else if (now !== before) {
        hashes.set(path, now);
        changes.push({ file: path, kind: before === undefined ? 'added' : 'changed' });
      }
    }
    pending.clear();
    if (changes.length) changed(changes);
  };
  // A throw from a timer or an unheard 'error' event would end the process, and the preview with it.
  const settled = () => {
    try {
      flush();
    } catch (err) {
      pending.clear();
      failed(err as Error);
    }
  };
  const watchers: FSWatcher[] = roots.map((root) => {
    scan(root);
    const watcher = watch(root, { recursive: true }, (_event, name) => {
      if (!name || IGNORED.test(String(name))) return;
      pending.add(join(root, String(name)));
      clearTimeout(timer);
      timer = setTimeout(settled, settle);
    });
    watcher.on('error', failed);
    return watcher;
  });
  return () => {
    clearTimeout(timer);
    for (const w of watchers) w.close();
  };
}
