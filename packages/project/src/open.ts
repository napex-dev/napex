// Zero-config opening: finds sfdx-project.json, reads its package directories as the source folders, and builds the project schema, the standard schema with the source on top (docs/explanation/design/project.md).

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closestStandardVersion, diskTree, openStandardSchema, type OrgSetting, type SourceFolder } from '@napex/mirror';
import type { OrgSchema } from '@napex/plugin-api';
import { setParseCache } from '@napex/parser';
import { folderParseCache, parseCacheDir } from './cache.ts';
import { packageFlags } from './packages.ts';
import { projectSchema } from './schema.ts';
import { settingsWithFlags } from './settings.ts';
import { apexTriggerRows, flowViewRows } from './setup-metadata-views.ts';
import { apexClassRows, setupRecords, withRunningUser, type SetupSet, type UserFlags } from './setup.ts';
import { loadSources, type Project, type ProjectConfig, type ProjectUser } from './sources.ts';
import { variantFor, variantRecordTypes } from './variants.ts';

export { DEFAULT_ORG_DOMAIN, projectSchema, type SchemaOptions } from './schema.ts';
export { SWITCHABLE } from './settings.ts';

export const SFDX_PROJECT_FILE = 'sfdx-project.json';

/** The duplicate rules and matching rules a new org starts with, as source retrieved from a scratch org; loaded first, under the project's own. */
const DEFAULT_RULES = join(dirname(fileURLToPath(import.meta.url)), '..', 'default-rules');

/** What a run is told on the command line; the entry point of every flag a later ticket adds. */
export interface ProjectFlags extends UserFlags {
  /** The org variant whose standard schema the run reads (docs/explanation/design/project.md); `default` when not named. Internal: no command line or .napexrc flag sets it, the setting flags choose the variant. */
  variant?: string;
  /** Source folders given on the command line or in .napexrc, with the namespace a library's classes load under; absolute, or `~/`. */
  sources?: { path: string; namespace?: string }[];
  /** Org settings the command line or .napexrc states; every other setting has the variant's value (docs/explanation/design/saves.md). */
  settings?: Partial<Record<OrgSetting, boolean>>;
  /** `--currency DKK`: the org's currency (`--locale` and `--timezone` are UserFlags, as the User row has them too). */
  currency?: string;
  /** Load the duplicate rules and matching rules a new org starts with (default-rules/); a source rule of the same name replaces one. */
  defaultDuplicateRules?: boolean;
  /** The org has middle names on: Contact, Lead and User have MiddleName. An org enables them in its name settings, which a new org does not and source of an app seldom holds. */
  middleNames?: boolean;
  /** Package signature files, from `napex package add --output`: each loads as stubs (docs/explanation/design/project.md); absolute, or `~/`. */
  packages?: string[];
  /** A folder of Apex fakes, one subfolder per package namespace (`<fakes>/<ns>`); absolute, or `~/`. */
  fakes?: string;
  /** `--key-prefix Object__c=a1A`: the key prefix the org assigned to a custom object, for a run whose Apex or flows hold record Ids of it. */
  keyPrefixes?: Record<string, string>;
}

/** A project opened from its sfdx-project.json. */
export interface OpenedProject extends Project {
  /** The standard schema's API version the project schema was built on. */
  apiVersion: string;
  /** What to tell the user about how the project was opened, one line each (a standard schema other than the project's API version). */
  notes: string[];
  /** The standard objects the source customizes that the standard schema lacks: reaching their fields is a Gap. */
  missingStandard: string[];
  /** The project schema: the standard schema with the source on top. */
  schema: OrgSchema;
  /** The user defaults the flags gave. */
  user?: ProjectUser;
  /** The run's setup records (built in, source, the running user and the organization), with `runningUser` as the user's Id and `organization` as the Organization row's. */
  setupRecords(runningUser: string, organization?: string): SetupSet[];
}

/** The folder holding sfdx-project.json, walking up from `folder`; undefined when there is none. */
export function findProjectRoot(folder: string): string | undefined {
  for (let dir = resolve(folder); ; dir = dirname(dir)) {
    if (existsSync(join(dir, SFDX_PROJECT_FILE))) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}

/** The project of `folder` (or the folder above it that holds sfdx-project.json), ready to run. Writes nothing. */
export function openProject(folder: string, flags: ProjectFlags = {}): OpenedProject {
  const root = findProjectRoot(folder);
  if (!root) throw new Error(`no ${SFDX_PROJECT_FILE} in ${resolve(folder)} or any folder above it`);
  const sfdx = JSON.parse(readFileSync(join(root, SFDX_PROJECT_FILE), 'utf8')) as { packageDirectories?: { path: string }[]; namespace?: string; sourceApiVersion?: string; apexTestAccess?: { permissionSets?: string[] } };
  const config: ProjectConfig = {
    sources: (sfdx.packageDirectories ?? []).map((d) => ({ path: d.path })).concat(flags.sources ?? []),
    packages: packageFlags(flags.packages ?? [], flags.fakes),
  };
  const variant = variantFor(flags);
  const standard = closestStandardVersion(sfdx.sourceApiVersion, variant);
  const store = openStandardSchema(standard.apiVersion, variant);
  // NAPEX_NO_CACHE=1 parses everything afresh; the cache lives in the user cache folder, not the project.
  setParseCache(process.env.NAPEX_NO_CACHE ? undefined : folderParseCache(parseCacheDir(root)));
  const project = loadSources(config, root);
  const sourceFolders: SourceFolder[] = [...(flags.defaultDuplicateRules ? [{ tree: diskTree(DEFAULT_RULES) }] : []), ...project.sources];
  const { schema, missingStandard, recordTypeRows } = projectSchema(store, {
    sourceFolders,
    ownNamespace: sfdx.namespace || undefined,
    classNames: [...project.classes.keys()],
    settings: settingsWithFlags(store.orgSettings(), flags.settings),
    variantRecordTypes: variantRecordTypes(variant),
    permissionSets: flags.assignPerms ?? sfdx.apexTestAccess?.permissionSets,
    middleNames: flags.middleNames,
    keyPrefixes: flags.keyPrefixes,
  });
  const classRows = apexClassRows([...new Set(project.classes.values())]);
  const classIds = new Map(classRows.map((c) => [String(c.Name).toLowerCase(), String(c.Id)]));
  const views = flowViewRows([...project.flows.values()]);
  const setup = [...setupRecords(sourceFolders, { ...flags, testAccessPerms: sfdx.apexTestAccess?.permissionSets }, classIds), { sobject: 'RecordType', rows: recordTypeRows }, { sobject: 'ApexClass', rows: classRows }, { sobject: 'ApexTrigger', rows: apexTriggerRows(project.triggers) }, { sobject: 'FlowDefinitionView', rows: views.definitions }, { sobject: 'FlowVersionView', rows: views.versions }];
  const user = userDefaults(flags);
  return { ...project, apiVersion: standard.apiVersion, notes: standard.note ? [standard.note] : [], missingStandard, schema, setupRecords: (runningUser, organization) => withRunningUser(setup, runningUser, organization), ...(user && { user }) };
}

/** The user defaults the flags give; nothing when none is given. */
function userDefaults(flags: ProjectFlags): ProjectUser | undefined {
  const user: ProjectUser = { ...(flags.locale && { locale: flags.locale }), ...(flags.timeZone && { timeZone: flags.timeZone }), ...(flags.currency && { currency: flags.currency }) };
  return Object.keys(user).length ? user : undefined;
}
