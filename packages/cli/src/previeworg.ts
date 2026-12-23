// What the preview's worker thread loads to open the live org as this command would open the project.

import { openLiveOrg, readOrgData, type LiveOrg } from '@napex/project';
import { projectFor, type SessionOptions } from './testrun.ts';

export interface PreviewOrgData {
  project: SessionOptions;
  seedDir?: string;
}

export function openOrg({ project, seedDir }: PreviewOrgData): LiveOrg {
  return openLiveOrg(() => projectFor(project), { seed: (opened) => readOrgData(opened, seedDir).records });
}
