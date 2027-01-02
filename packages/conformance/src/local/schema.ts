// The schema a conformance case runs against (docs/explanation/design/project.md): the standard schema of the case's variant with the conformance org's own source on top, as a user's project is opened, plus the org data that is the scratch org's alone (org-data/).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SchemaStore, diskTree, openStandardSchema, rulesOnDescribe, type SchemaIndex, type OrgSettings, type SObjectSchema, type SourceFolder } from '@napex/schema';
import type { CustomMetadataRecord, OrgSchema, SObjectDescribe, SObjectLookup, SeedRecord } from '@napex/apex-model';
import { addPackageGrants, builtInObjectPermissions, installGrantsOf, projectSchema, setupRecords, variantRecordTypes, withRunningUser, type InstallGrants, type SetupBuilder } from '@napex/project';
import { HOLIDAY_HOURS, RUNNING_USER_ID, readSetupRecords } from '@napex/org/records';
import { SOURCE_PROFILE } from '@napex/org/access';
import { variantInstall, variantNamespace } from '../scratch-orgs/variants.ts';

export const CONFORMANCE_API_VERSION = '68.0';

export const ORG_SOURCE_DIR = fileURLToPath(new URL('../../org/main', import.meta.url));
export const VARIANT_SOURCE_DIR = fileURLToPath(new URL('../../org/variant-source', import.meta.url));
export const ORG_DATA_DIR = fileURLToPath(new URL('../../org-data', import.meta.url));

const ORG_ASSIGNED = JSON.parse(readFileSync(join(ORG_DATA_DIR, 'org-assigned.json'), 'utf8')) as { keyPrefixes: Record<string, string>; recordTypeIds: Record<string, string>; hiddenFields: string[] };
const KEY_PREFIXES: Record<string, string> = Object.fromEntries(Object.entries(ORG_ASSIGNED.keyPrefixes).map(([n, p]) => [n.toLowerCase(), p]));

function withOrgAssigned(o: SObjectDescribe): SObjectDescribe {
  const recordTypes = o.recordTypes?.map((r) => ({ ...r, ...(ORG_ASSIGNED.recordTypeIds[`${o.name}.${r.developerName}`] && { id: ORG_ASSIGNED.recordTypeIds[`${o.name}.${r.developerName}`] }) }));
  const fields = o.fields.map((f) => (ORG_ASSIGNED.hiddenFields.includes(`${o.name}.${f.name}`) ? { ...f, hidden: true as const } : f));
  return { ...o, ...(recordTypes && { recordTypes }), fields };
}

function withStandardChildren(described: SObjectSchema, standard: SObjectSchema | undefined): SObjectSchema {
  const held = new Set(described.childRelationships?.map((c) => `${c.childSObject}.${c.field}`));
  const left = standard?.childRelationships?.filter((c) => !held.has(`${c.childSObject}.${c.field}`));
  return left?.length ? { ...described, childRelationships: [...(described.childRelationships ?? []), ...left] } : described;
}

export const RUNNING_USER_SETS = [
  'Sb_Conformance',
  'Sb_Conformance_Hist',
  'Sb_Conformance_Lead',
  'Sb_Conformance_Readonly',
  'Sb_Conformance_Stop',
  'Sb_Conformance_Wf',
  'Sb_NpspRules',
  'Sb_NpspSaves',
  'Sb_NpspValues',
  'Sb_Open',
  'Sb_RecordTypeDefaults',
  'Sb_RecordTypes',
  'Sb_UiData',
];

const NO_NAMESPACE = 'unpackaged';
const OWN_PREFIX = 'Sb_';

function packageFolders(variant: string): SourceFolder[] {
  const dir = join(VARIANT_SOURCE_DIR, 'packaged');
  const namespaced = readdirSync(dir).filter((name) => name !== NO_NAMESPACE).map((name) => ({ tree: diskTree(join(dir, name)), namespace: name }));
  const own = join(VARIANT_SOURCE_DIR, variant, NO_NAMESPACE);
  return [...namespaced, ...(existsSync(own) ? [{ tree: diskTree(own) }] : [])];
}

function sourceFolders(variant: string): SourceFolder[] {
  const own = join(VARIANT_SOURCE_DIR, variant);
  const namespace = variantNamespace(variant);
  const main = { tree: diskTree(ORG_SOURCE_DIR) };
  if (variantInstall(variant)) return [main, ...packageFolders(variant)];
  return [main, ...(existsSync(own) ? [{ tree: diskTree(own), ...(namespace && { namespace }) }] : [])];
}

function caseClassNames(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) caseClassNames(p, out);
    else if (name.endsWith('.cls')) out.push(basename(name, '.cls'));
  }
  return out;
}

const filesOf = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -'.json'.length)) : []);

function orgData(variant: string): SchemaStore {
  const own = join(ORG_DATA_DIR, 'variants', variant);
  const records = new Map([...filesOf(join(ORG_DATA_DIR, 'records')).map((n) => [n, join(ORG_DATA_DIR, 'records', `${n}.json`)] as const), ...filesOf(join(own, 'records')).map((n) => [n, join(own, 'records', `${n}.json`)] as const)]);
  const object = (n: string) => JSON.parse(readFileSync(join(ORG_DATA_DIR, 'objects', `${n}.json`), 'utf8')) as { name: string; keyPrefix?: string; custom?: boolean };
  const org = JSON.parse(readFileSync(join(ORG_DATA_DIR, 'org.json'), 'utf8')) as Pick<SchemaIndex, 'orgDomain' | 'runningUser'>;
  const index: SchemaIndex = {
    from: { org: 'sandbar-conformance', apiVersion: CONFORMANCE_API_VERSION },
    builtAt: '',
    complete: false,
    objects: filesOf(join(ORG_DATA_DIR, 'objects')).map((n) => ({ name: n, ...(object(n).keyPrefix && { keyPrefix: object(n).keyPrefix }), ...(object(n).custom && { custom: true }) })),
    customMetadata: filesOf(join(ORG_DATA_DIR, 'customMetadata')),
    records: [...records.keys()].sort(),
    ...org,
  };
  const read = <T>(file: string | undefined): T | undefined => (file && existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : undefined);
  return new SchemaStore(index, {
    object: (n) => read<SObjectSchema>(join(ORG_DATA_DIR, 'objects', `${n}.json`)),
    customMetadata: (type) => read<CustomMetadataRecord[]>(join(ORG_DATA_DIR, 'customMetadata', `${type}.json`)),
    records: (sobject) => read<CustomMetadataRecord[]>(records.get(sobject)),
  });
}

function sharingModelsOf({ sharingModel, externalSharingModel }: SObjectDescribe): Pick<SObjectDescribe, 'sharingModel' | 'externalSharingModel'> {
  return { ...(sharingModel && { sharingModel }), ...(externalSharingModel && { externalSharingModel }) };
}

export function scratchSchema(variant: string, classesDir: string, settings: Partial<OrgSettings> = {}): { org: OrgSchema; setup: SeedRecord[] } {
  const standard = openStandardSchema(CONFORMANCE_API_VERSION, variant);
  const ownNamespace = variantNamespace(variant);
  const { schema, packaged } = projectSchema(standard, { sourceFolders: sourceFolders(variant), ...(ownNamespace && { ownNamespace }), classNames: caseClassNames(classesDir), settings: { ...standard.orgSettings(), ...settings }, variantRecordTypes: variantRecordTypes(variant), permissionSets: RUNNING_USER_SETS });
  const data = orgData(variant);
  const recordTypes = data.setupRecords(RUNNING_USER_ID).filter((s) => s.sobject === 'RecordType').flatMap((s) => s.rows);
  const lacked = new Set([...(variant === 'communities' ? [] : ['accountbrand']), ...(settings.productSchedules ? [] : ['opportunitylineitemschedule'])]);
  const inTheOrg = (name: string) => !lacked.has(name.toLowerCase()) && !(ownNamespace && name.includes('__') && !name.toLowerCase().startsWith(`${ownNamespace.toLowerCase()}__`));
  const built = new Map<string, SObjectDescribe | undefined>();
  const listed = (name: string) => {
    const key = name.toLowerCase();
    if (lacked.has(key)) return undefined;
    if (!built.has(key)) {
      const described = data.sobject(name);
      const own = schema.sobject(name);
      const o = described && own ? { ...rulesOnDescribe(withStandardChildren(described, standard.sobject(name) as SObjectSchema | undefined), own as SObjectSchema), ...sharingModelsOf(own) } : (described ?? own);
      const prefix = KEY_PREFIXES[key];
      built.set(key, o && withOrgRecordTypeIds(withOrgAssigned(prefix ? { ...o, keyPrefix: prefix } : o), recordTypes));
    }
    return built.get(key);
  };
  const sobject = (name: string, opts?: SObjectLookup) => listed(name) ?? (opts?.unlisted ? schema.sobject(name, opts) : undefined);
  const org: OrgSchema = {
    ...schema,
    hidesFields: true,
    mayBeType: (name) => data.objectName(name) !== undefined || schema.mayBeType(name),
    sobject,
    sobjectNames: () => [...new Set([...schema.sobjectNames(), ...data.sobjectNames()])].filter(inTheOrg),
    sobjectByKeyPrefix: (prefix) => {
      const named = Object.entries(KEY_PREFIXES).find(([, p]) => p === prefix)?.[0];
      const described = named ? { name: named } : data.sobjectByKeyPrefix(prefix);
      return described ? sobject(described.name) : schema.sobjectByKeyPrefix(prefix);
    },
    customMetadata: (type) => {
      const records = data.customMetadata(type);
      return records.length ? records : schema.customMetadata(type);
    },
    orgDomain: () => data.orgDomain(),
  };
  const exported = variantInstall(variant) ? withoutOwnProfiles(data.setupRecords(RUNNING_USER_ID)) : data.setupRecords(RUNNING_USER_ID);
  const fromSource = withRunningUser(setupRecords(sourceFolders(variant)), RUNNING_USER_ID);
  return { org, setup: readSetupRecords([...withHolidayHours(exported, fromSource), ...rowsOnlyInSource(fromSource), ...conformanceGrants(exported, fromSource), ...setsNotExported(fromSource), profileGrants(exported), ...packageRows(exported, variant, installGrantsOf(packaged))], (n) => org.sobject(n)).records };
}

function withOrgRecordTypeIds(o: SObjectDescribe, rows: readonly CustomMetadataRecord[]): SObjectDescribe {
  const idOfType = (developerName: string) => rows.find((r) => r.SobjectType === o.name && r.DeveloperName === developerName)?.Id;
  if (!o.recordTypes) return o;
  return { ...o, recordTypes: o.recordTypes.map((r) => ({ ...r, ...(!r.master && typeof idOfType(r.developerName) === 'string' && { id: idOfType(r.developerName) as string }) })) };
}

function profileGrants(exported: { sobject: string; rows: CustomMetadataRecord[] }[]): { sobject: string; rows: CustomMetadataRecord[] } {
  const of = (sobject: string) => (exported.find((s) => s.sobject === sobject)?.rows ?? []) as unknown as Record<string, unknown>[];
  const profiles = new Map(of('Profile').map((p) => [p.Id, String(p.Name)]));
  const sets = of('PermissionSet').filter((s) => s.IsOwnedByProfile === true && s.IsCustom === false);
  const rows = sets.flatMap((s) => builtInObjectPermissions(profiles.get(s.ProfileId) ?? '', String(s.Id))).map((r, i) => ({ Id: `110SB3${String(i + 1).padStart(9, '0')}`, ...r }));
  return { sobject: 'ObjectPermissions', rows: rows as unknown as CustomMetadataRecord[] };
}

const SETS_NOT_EXPORTED = ['Sb_Conformance_Hist'];

function setsNotExported(fromSource: ReturnType<typeof setupRecords>): Rows[] {
  const of = (sobject: string) => (fromSource.find((s) => s.sobject === sobject)?.rows ?? []) as CustomMetadataRecord[];
  const sets = of('PermissionSet').filter((s) => SETS_NOT_EXPORTED.includes(String(s.Name)));
  const ids = new Set(sets.map((s) => s.Id));
  const assignments = sets.map((s, i) => ({ Id: `0PaSB3${String(i + 1).padStart(9, '0')}`, AssigneeId: RUNNING_USER_ID, PermissionSetId: s.Id }) as CustomMetadataRecord);
  const grants = ['ObjectPermissions', 'FieldPermissions'].map((sobject) => ({ sobject, rows: of(sobject).filter((r) => ids.has(r.ParentId)) }));
  return [{ sobject: 'PermissionSet', rows: sets }, ...grants, { sobject: 'PermissionSetAssignment', rows: assignments }];
}

type Rows = { sobject: string; rows: CustomMetadataRecord[] };

function packageRows(exported: Rows[], variant: string, grants: InstallGrants): Rows[] {
  const install = variantInstall(variant);
  if (!install) return [];
  const own = withRunningUser(setupRecords(packageFolders(variant), {}, undefined, grants), RUNNING_USER_ID);
  const ownRows = (sobject: string) => (own.find((s) => s.sobject === sobject)?.rows ?? []) as Record<string, unknown>[];
  const held = new Set((exported.find((s) => s.sobject === 'Profile')?.rows ?? []).map((p) => (p as unknown as Record<string, unknown>).Name));
  const added = new Set(ownRows('Profile').filter((p) => !held.has(p.Name)).map((p) => p.Id));
  const sourceSets = ownRows('PermissionSet').filter((s) => s.Description === SOURCE_PROFILE && added.has(s.ProfileId));
  const sourceSetIds = new Set(sourceSets.map((s) => s.Id));
  const sourceProfiles = ownRows('Profile').filter((p) => added.has(p.Id));
  const of = (sobject: string) => (exported.find((s) => s.sobject === sobject)?.rows ?? []) as unknown as Record<string, unknown>[];
  const rows = new Map<string, Record<string, unknown>[]>([
    ['UserLicense', [...of('UserLicense'), ...ownRows('UserLicense')]],
    ['Profile', [...of('Profile'), ...sourceProfiles]],
    ['PermissionSet', [...of('PermissionSet'), ...sourceSets]],
    ['FieldPermissions', ownRows('FieldPermissions').filter((r) => sourceSetIds.has(r.ParentId))],
    ['ObjectPermissions', []],
  ]);
  let minted = 0;
  const builder: SetupBuilder = {
    runningUser: RUNNING_USER_ID,
    rows: (sobject) => (rows.get(sobject) ?? []) as ReturnType<SetupBuilder['rows']>,
    add: (sobject, row) => void rows.get(sobject)!.push(row),
    idOf: (prefix) => `${prefix}SB3${String(++minted).padStart(9, '0')}`,
    find: () => undefined,
  };
  addPackageGrants(builder, grants, install);
  const numbered = (sobject: string, prefix: string): Rows => ({ sobject, rows: rows.get(sobject)!.map((r, i) => ({ ...r, Id: `${prefix}SB3${String(i + 1).padStart(9, '0')}` })) as unknown as CustomMetadataRecord[] });
  return [
    { sobject: 'Profile', rows: sourceProfiles as unknown as CustomMetadataRecord[] },
    { sobject: 'PermissionSet', rows: sourceSets as unknown as CustomMetadataRecord[] },
    numbered('FieldPermissions', '01k'),
    numbered('ObjectPermissions', '111'),
  ];
}

function withoutOwnProfiles(exported: Rows[]): Rows[] {
  const profiles = exported.find((s) => s.sobject === 'Profile')?.rows ?? [];
  const own = new Set(profiles.filter((p) => String(p.Name).startsWith(OWN_PREFIX)).map((p) => p.Id));
  return exported.map((s) => {
    if (s.sobject === 'Profile') return { sobject: s.sobject, rows: s.rows.filter((r) => !own.has(r.Id)) };
    return s.sobject === 'PermissionSet' ? { sobject: s.sobject, rows: s.rows.filter((r) => !own.has(r.ProfileId)) } : s;
  });
}

function withHolidayHours(exported: Rows[], fromSource: ReturnType<typeof setupRecords>): Rows[] {
  const linked = new Map((fromSource.find((s) => s.sobject === 'Holiday')?.rows ?? []).map((r) => [r.Name, r[HOLIDAY_HOURS]]));
  return exported.map((s) => (s.sobject === 'Holiday' ? { ...s, rows: s.rows.map((r) => ({ ...r, [HOLIDAY_HOURS]: linked.get(r.Name as string) ?? '[]' }) as CustomMetadataRecord) } : s));
}

function rowsOnlyInSource(fromSource: ReturnType<typeof setupRecords>): { sobject: string; rows: CustomMetadataRecord[] }[] {
  const sobjects = [
    'Folder',
    'StaticResource',
  ];
  return fromSource.filter((s) => sobjects.includes(s.sobject)).map((s) => ({ sobject: s.sobject, rows: s.rows as CustomMetadataRecord[] }));
}

const GRANTS_FROM_SOURCE = [
  'Sb_Conformance',
  'Sb_RecordTypeDefaults',
];

function conformanceGrants(exported: { sobject: string; rows: CustomMetadataRecord[] }[], fromSource: ReturnType<typeof setupRecords>): { sobject: string; rows: CustomMetadataRecord[] }[] {
  const idIn = (sets: readonly { sobject: string; rows: readonly { Name?: unknown; Id?: unknown }[] }[], name: string) => sets.find((s) => s.sobject === 'PermissionSet')?.rows.find((r) => r.Name === name)?.Id;
  return GRANTS_FROM_SOURCE.flatMap((name) => {
    const mine = idIn(exported, name);
    const source = idIn(fromSource, name);
    if (typeof mine !== 'string' || typeof source !== 'string') return [];
    return ['ObjectPermissions', 'FieldPermissions'].map((sobject) => ({
      sobject,
      rows: (fromSource.find((s) => s.sobject === sobject)?.rows ?? []).filter((r) => r.ParentId === source).map((r) => ({ ...r, ParentId: mine }) as CustomMetadataRecord),
    }));
  });
}
