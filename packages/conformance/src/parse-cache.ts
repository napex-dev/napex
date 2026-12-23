// The parse cache of the cases' classes (docs/explanation/design/language.md): a test case loads every class of its folder, so without it one check parses the same files over and over.

import { join } from 'node:path';
import { setParseCache } from '@napex/parser';
import { cacheRoot, folderParseCache } from '@napex/project';

/**
 * Turns the parse cache on for a run of cases. One folder serves every checkout: a key holds the source, its path
 * under the cases folder and the parser's version, so worktrees share entries and never read a stale one.
 */
export function cacheCaseParses(): void {
  setParseCache(process.env.NAPEX_NO_CACHE ? undefined : folderParseCache(join(cacheRoot(), 'conformance', 'parse')));
}
