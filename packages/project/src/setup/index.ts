// The setup records of a run: the org's own and the source's, the seed data, and the running user they are shaped around.

export { builtInObjectPermissions } from './builtin-object-permissions.ts';
export { readOrgData, readSetupData } from './org-data.ts';
export { apexClassRows, setupRecords, withRunningUser, type SetupSet, type UserFlags } from './setup.ts';
export { addPackageGrants, type InstallGrants } from './setup-permissions.ts';
export type { SetupBuilder } from './setup-users.ts';
