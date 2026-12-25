// The records a run starts with: the seed CSVs of a folder, and the setup records of the source.

import type { OrgSchema, SeedRecord } from '@napex/apex-model';
import { ORGANIZATION_ID, RUNNING_USER_ID, readSeed, readSetupRecords } from '@napex/org/records';
import { seedFiles } from './seed.ts';
import type { SetupSet } from './setup.ts';

export function readOrgData(project: { schema: OrgSchema }, seedDir?: string): { records: SeedRecord[]; files: number; warnings: string[] } {
  const files = seedFiles(seedDir);
  if (!files.length) return { records: [], files: 0, warnings: [] };
  const seed = readSeed(files, (name) => project.schema.sobject(name));
  return { records: seed.records, files: files.length, warnings: seed.warnings };
}

export function readSetupData(project: { schema: OrgSchema; setupRecords(runningUser: string, organization: string): SetupSet[] }): { records: SeedRecord[]; warnings: string[] } {
  const sets = project.setupRecords(RUNNING_USER_ID, ORGANIZATION_ID);
  return sets.length ? readSetupRecords(sets, (name) => project.schema.sobject(name)) : { records: [], warnings: [] };
}
