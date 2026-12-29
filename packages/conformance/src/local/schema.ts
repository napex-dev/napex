// The schema a conformance case runs against (docs/explanation/design/project.md): the standard schema of the case's variant with the conformance org's own source on top, as a user's project is opened, plus the org data that is the scratch org's alone (org-data/).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SchemaStore, diskTree, openStandardSchema, rulesOnDescribe, type SchemaIndex, type OrgSettings, type SObjectSchema, type SourceFolder } from '@napex/schema';
import type { CustomMetadataRecord, OrgSchema, SObjectDescribe, SObjectLookup, SeedRecord } from '@napex/apex-model';
import { builtInObjectPermissions, projectSchema, setupRecords, variantRecordTypes, withRunningUser } from '@napex/project';
import { RUNNING_USER_ID, readSetupRecords } from '@napex/org/records';
import { packageFieldGrants, takesPackageGrants, type FieldGrant } from '@napex/org/access';
import { variantInstall, variantNamespace } from '../scratch-orgs/variants.ts';

export const CONFORMANCE_API_VERSION = '68.0';

export const ORG_SOURCE_DIR = fileURLToPath(new URL('../../org/main', import.meta.url));
export const VARIANT_SOURCE_DIR = fileURLToPath(new URL('../../org/variant-source', import.meta.url));
const ORG_DATA_DIR = fileURLToPath(new URL('../../org-data', import.meta.url));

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
  'Sb_Conformance_Lead',
  'Sb_Conformance_Readonly',
  'Sb_Conformance_Stop',
  'Sb_Conformance_Wf',
  'Sb_NpspRules',
  'Sb_NpspSaves',
  'Sb_NpspValues',
  'Sb_RecordTypeDefaults',
  'Sb_RecordTypes',
  'Sb_UiData',
];

function packageFolders(variant: string): SourceFolder[] {
  if (!variantInstall(variant)) return [];
  const dir = join(VARIANT_SOURCE_DIR, 'packaged');
  return readdirSync(dir).map((namespace) => ({ tree: diskTree(join(dir, namespace)), namespace }));
}

function sourceFolders(variant: string): SourceFolder[] {
  const own = join(VARIANT_SOURCE_DIR, variant);
  const namespace = variantNamespace(variant);
  return [{ tree: diskTree(ORG_SOURCE_DIR) }, ...(existsSync(own) ? [{ tree: diskTree(own), ...(namespace && { namespace }) }] : []), ...packageFolders(variant)];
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

export function scratchSchema(variant: string, classesDir: string, settings: Partial<OrgSettings> = {}): { org: OrgSchema; setup: SeedRecord[] } {
  const standard = openStandardSchema(CONFORMANCE_API_VERSION, variant);
  const { schema, packagedFields } = projectSchema(standard, { sourceFolders: sourceFolders(variant), classNames: caseClassNames(classesDir), settings: { ...standard.orgSettings(), ...settings }, variantRecordTypes: variantRecordTypes(variant), permissionSets: RUNNING_USER_SETS });
  const data = orgData(variant);
  const recordTypes = data.setupRecords(RUNNING_USER_ID).filter((s) => s.sobject === 'RecordType').flatMap((s) => s.rows);
  const built = new Map<string, SObjectDescribe | undefined>();
  const listed = (name: string) => {
    const key = name.toLowerCase();
    if (!built.has(key)) {
      const described = data.sobject(name);
      const own = schema.sobject(name);
      const o = described && own ? rulesOnDescribe(withStandardChildren(described, standard.sobject(name) as SObjectSchema | undefined), own as SObjectSchema) : (described ?? own);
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
    sobjectNames: () => [...new Set([...schema.sobjectNames(), ...data.sobjectNames()])],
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
  const exported = data.setupRecords(RUNNING_USER_ID);
  const fromSource = withRunningUser(setupRecords(sourceFolders(variant)), RUNNING_USER_ID);
  const packaged = variantInstall(variant) ? packagedFields.flatMap((p) => packageFieldGrants(p.object, p.fields)) : [];
  return { org, setup: readSetupRecords([...exported, ...rowsOnlyInSource(fromSource), ...conformanceGrants(exported, fromSource), profileGrants(exported), installGrants(exported, packaged, variantInstall(variant))], (n) => org.sobject(n)).records };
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

function installGrants(exported: { sobject: string; rows: CustomMetadataRecord[] }[], grants: readonly FieldGrant[], install: 'all' | 'admins' | undefined): { sobject: string; rows: CustomMetadataRecord[] } {
  const of = (sobject: string) => (exported.find((s) => s.sobject === sobject)?.rows ?? []) as unknown as Record<string, unknown>[];
  const admin = of('Profile').find((p) => p.Name === 'System Administrator')?.Id;
  const licenses = new Map(of('UserLicense').map((l) => [l.Id, String(l.Name)]));
  const licenseOf = new Map(of('Profile').map((p) => [p.Id, licenses.get(p.UserLicenseId)]));
  const sets = of('PermissionSet').filter((s) => s.IsOwnedByProfile === true && (install === 'admins' ? s.ProfileId === admin : takesPackageGrants(licenseOf.get(s.ProfileId))));
  const rows = sets.flatMap((s) => grants.map((g) => ({ ParentId: s.Id, ...g }))).map((r, i) => ({ Id: `01kSB3${String(i + 1).padStart(9, '0')}`, ...r }));
  return { sobject: 'FieldPermissions', rows: rows as unknown as CustomMetadataRecord[] };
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
