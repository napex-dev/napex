// What the worker thread of a test's preview loads: the live org over a fixture copy and its seed.

import { join } from 'node:path';
import { openProject, readOrgData } from '@napex/project';
import { openLiveOrg, type LiveOrg } from '@napex/project/live';

export function openOrg({ root }: { root: string }): LiveOrg {
  return openLiveOrg(() => openProject(root), { seed: (project) => readOrgData(project, join(root, 'seed')).records });
}
