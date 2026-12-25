// The parse cache of the cases' classes (docs/explanation/design/language.md): a test case loads every class of its folder, so without it one check parses the same files over and over.

import { join } from 'node:path';
import { setParseCache } from '@napex/apex-parser';
import { cacheRoot, folderParseCache } from '@napex/project';

export function cacheCaseParses(): void {
  setParseCache(process.env.NAPEX_NO_CACHE ? undefined : folderParseCache(join(cacheRoot(), 'conformance', 'parse')));
}
