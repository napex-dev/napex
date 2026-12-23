// `napex cache clear`: empties the cache of the project around the working folder.

import { clearProjectCache, findProjectRoot, projectCacheDir } from '@napex/project';
import { sym } from '../format.ts';
import { CliError, type Invocation } from '../invocation.ts';

export function cacheClearCommand(inv: Invocation): void {
  const base = findProjectRoot(inv.cwd);
  if (!base) throw new CliError('no sfdx-project.json in the working folder or any folder above it');
  clearProjectCache(base);
  console.log(` ${sym.pass} cleared ${projectCacheDir(base)}`);
}
