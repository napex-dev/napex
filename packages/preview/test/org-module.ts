// What the worker thread of a test's preview loads: the live org over a fixture copy and its seed.

import { join } from 'node:path';
import { openLiveOrg, openProject, readOrgData, type LiveOrg } from '@napex/project';

export function openOrg({ root }: { root: string }): LiveOrg {
  return openLiveOrg(() => openProject(root), { seed: (project) => readOrgData(project, join(root, 'seed')).records });
}
