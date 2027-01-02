// What saved files mean for the pages and the org: which modules get new URLs, whether a page restarts and whether the org reloads.

import { extname, sep } from 'node:path';
import { isApex, type Problems } from './problems.ts';
import type { Source } from './source.ts';

export interface Change {
  file: string;
  kind: 'added' | 'changed' | 'removed';
}

export interface Hot {
  type: 'hot';
  kind: 'template' | 'style';
  from: string;
  to: string;
}

export interface Saved {
  restart: boolean;
  hot: Hot[];
  apex: boolean;
  metadata: boolean;
}

export function takeSave(changes: Change[], source: Source, problems: Problems): Saved {
  const saved: Saved = { restart: false, hot: [], apex: false, metadata: false };
  source.forget();
  for (const { file, kind } of changes) {
    const extension = extname(file);
    problems.forget(file);
    try {
      const problem = kind === 'removed' ? undefined : problems.of(file);
      if (file.split(sep).includes('lwc')) {
        if (problem) problems.broken(problem);
        if (kind !== 'changed' || file.endsWith('.xml')) saved.restart = true;
        else if (!problem) {
          const urls = source.modules.bump(file);
          if (urls && (extension === '.html' || extension === '.css')) saved.hot.push({ type: 'hot', kind: extension === '.html' ? 'template' : 'style', ...urls });
          else saved.restart = true;
        }
      } else if (isApex(file)) {
        saved.apex = true;
        if (problem) problems.broken(problem);
      } else {
        saved.metadata = true;
        if (/staticresources|\.labels?\b|messageChannels|customPermissions|permissionsets/.test(file)) saved.restart = true;
      }
    } catch (err) {
      problems.broken({ file, message: (err as Error).message });
    }
  }
  return saved;
}
