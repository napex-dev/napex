// What the preview's worker thread loads to open the live org as this command would open the project.

import { openProject, readOrgData, type ProjectFlags } from '@napex/project';
import { openLiveOrg, type LiveOrg } from '@napex/project/live';

export interface PreviewOrgData {
  project: { folder: string; flags?: ProjectFlags };
  seedDir?: string;
}

export function openOrg({ project, seedDir }: PreviewOrgData): LiveOrg {
  return openLiveOrg(() => openProject(project.folder, project.flags), { seed: (opened) => readOrgData(opened, seedDir).records });
}
