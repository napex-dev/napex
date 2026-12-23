// Where Napex keeps what it remembers between runs: one folder per project in the user cache folder, never in the repo (docs/explanation/design/project.md), and the parse cache that lives in it.

import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { threadId } from 'node:worker_threads';
import type { ParseCache } from '@napex/parser';

/** The user cache folder: NAPEX_CACHE_DIR when set (tests point it at a temp folder), else ~/.cache/napex. */
export function cacheRoot(): string {
  return process.env.NAPEX_CACHE_DIR ?? join(homedir(), '.cache', 'napex');
}

/** This project's cache folder, named for the project folder and a hash of its full path so two projects never share one. */
export function projectCacheDir(base: string): string {
  // The real path, so /var/x and /private/var/x (macOS) and a link to the project name one folder.
  const full = existsSync(base) ? realpathSync(base) : resolve(base);
  return join(cacheRoot(), `${basename(full)}-${createHash('sha256').update(full).digest('hex').slice(0, 12)}`);
}

/** Where this project's parsed files are kept. */
export const parseCacheDir = (base: string): string => join(projectCacheDir(base), 'parse');

/** Where this project's test times are kept. */
export const testTimesFile = (base: string): string => join(projectCacheDir(base), 'test-times.json');

/** Empties this project's cache; other projects' caches stay. */
export function clearProjectCache(base: string): void {
  rmSync(projectCacheDir(base), { recursive: true, force: true });
}

/**
 * A parse cache in a folder: one file per entry, written whole then renamed,
 * so a reader never sees half an entry. Its own .gitignore keeps it out of git.
 */
export function folderParseCache(dir: string): ParseCache {
  return {
    get: (key) => {
      try {
        return readFileSync(join(dir, key), 'utf8');
      } catch {
        return undefined;
      }
    },
    set: (key, value) => {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, '.gitignore'), '*\n');
      }
      const tmp = join(dir, `${key}.${process.pid}.${threadId}.${randomUUID()}.tmp`);
      writeFileSync(tmp, value);
      renameSync(tmp, join(dir, key));
    },
  };
}
