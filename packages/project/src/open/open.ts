// Zero-config opening: finds sfdx-project.json, reads its package directories as the source folders, and builds the project schema, the standard schema with the source on top (docs/explanation/design/project.md).

import type { Feature } from '@napex/apex-model';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installGrantsOf } from './install-grants.ts';
import { closestStandardVersion, diskTree, openStandardSchema, type SourceFolder } from '@napex/schema';
import type { OrgSchema } from '@napex/apex-model';
import { setParseCache } from '@napex/apex-parser';
import { folderParseCache, parseCacheDir } from './cache.ts';
import { packageFlags } from './packages.ts';
import { projectSchema } from './schema.ts';
import { settingsWithFlags, type ProjectFlags } from './settings.ts';
import { readSfdxProject, SFDX_PROJECT_FILE } from './sfdx-project.ts';
import { apexTriggerRows, flowViewRows } from './source/setup-metadata-views.ts';
import { apexClassRows, setupRecords, withRunningUser, type SetupSet } from '../setup/index.ts';
import { loadSources, type Project, type ProjectConfig, type ProjectUser } from './source/sources.ts';
import { variantFor, variantRecordTypes } from './variants.ts';

export { projectSchema } from './schema.ts';

const DEFAULT_RULES = join(dirname(fileURLToPath(import.meta.url)), '../../default-rules');

export interface OpenedProject extends Project {
  apiVersion: string;
  namespace: string | undefined;
  notes: string[];
  missingStandard: string[];
  unbuiltAutomations: Feature[];
  schema: OrgSchema;
  user?: ProjectUser;
  leaveOut?: string[];
  setupRecords(runningUser: string, organization?: string): SetupSet[];
}

export function findProjectRoot(folder: string): string | undefined {
  for (let dir = resolve(folder); ; dir = dirname(dir)) {
    if (existsSync(join(dir, SFDX_PROJECT_FILE))) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}

export function openProject(folder: string, flags: ProjectFlags = {}): OpenedProject {
  const root = findProjectRoot(folder);
  if (!root) throw new Error(`no ${SFDX_PROJECT_FILE} in ${resolve(folder)} or any folder above it`);
  const sfdx = readSfdxProject(root);
  const config: ProjectConfig = {
    sources: [...sfdx.packageDirectories.map((d) => ({ path: d.path })), ...(flags.sources ?? [])],
    packages: packageFlags(flags.packages ?? [], flags.fakes),
  };
  const variant = variantFor(flags);
  const standard = closestStandardVersion(sfdx.sourceApiVersion, variant);
  const store = openStandardSchema(standard.apiVersion, variant);
  setParseCache(process.env.NAPEX_NO_CACHE ? undefined : folderParseCache(parseCacheDir(root)));
  const project = loadSources(config, root);
  const sourceFolders: SourceFolder[] = [...(flags.defaultDuplicateRules ? [{ tree: diskTree(DEFAULT_RULES) }] : []), ...project.sources];
  const { schema, missingStandard, recordTypeRows, unbuiltAutomations, packaged } = projectSchema(store, {
    sourceFolders,
    ownNamespace: sfdx.namespace || undefined,
    classNames: [...project.classes.keys()],
    settings: settingsWithFlags(store.orgSettings(), flags.settings),
    variantRecordTypes: variantRecordTypes(variant),
    permissionSets: flags.assignPerms,
    keyPrefixes: flags.keyPrefixes,
  });
  const classRows = apexClassRows([...new Set(project.classes.values())]);
  const classIds = new Map(classRows.map((c) => [String(c.Name).toLowerCase(), String(c.Id)]));
  const views = flowViewRows([...project.flows.values()]);
  const setup = [...setupRecords(sourceFolders, flags, classIds, installGrantsOf(packaged)), { sobject: 'RecordType', rows: recordTypeRows }, { sobject: 'ApexClass', rows: classRows }, { sobject: 'ApexTrigger', rows: apexTriggerRows(project.triggers) }, { sobject: 'FlowDefinitionView', rows: views.definitions }, { sobject: 'FlowVersionView', rows: views.versions }];
  const user = userDefaults(flags);
  return { ...project, apiVersion: standard.apiVersion, namespace: sfdx.namespace || undefined, notes: standard.note ? [standard.note] : [], missingStandard, unbuiltAutomations, schema, setupRecords: (runningUser, organization) => withRunningUser(setup, runningUser, organization), ...(user && { user }), ...(flags.leaveOut && { leaveOut: flags.leaveOut }) };
}

function userDefaults(flags: ProjectFlags): ProjectUser | undefined {
  const user: ProjectUser = { ...(flags.locale && { locale: flags.locale }), ...(flags.timeZone && { timeZone: flags.timeZone }), ...(flags.currency && { currency: flags.currency }) };
  return Object.keys(user).length ? user : undefined;
}
