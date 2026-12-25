// Where Napex keeps what it remembers between runs: one folder per project in the user cache folder, never in the repo (docs/explanation/design/project.md), and the parse cache that lives in it.

import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { threadId } from 'node:worker_threads';
import type { ParseCache } from '@napex/apex-parser';

export function cacheRoot(): string {
  return process.env.NAPEX_CACHE_DIR ?? join(homedir(), '.cache', 'napex');
}

export function projectCacheDir(base: string): string {
  const full = existsSync(base) ? realpathSync(base) : resolve(base);
  return join(cacheRoot(), `${basename(full)}-${createHash('sha256').update(full).digest('hex').slice(0, 12)}`);
}

export const parseCacheDir = (base: string): string => join(projectCacheDir(base), 'parse');

export const testTimesFile = (base: string): string => join(projectCacheDir(base), 'test-times.json');

export function clearProjectCache(base: string): void {
  rmSync(projectCacheDir(base), { recursive: true, force: true });
}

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
