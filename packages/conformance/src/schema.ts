// The schema a conformance case runs against (docs/explanation/design/project.md): the standard schema of the case's variant with the conformance org's own source on top, as a user's project is opened, plus the org data that is the scratch org's alone (org-data/).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MirrorStore, diskTree, openStandardSchema, rulesOnDescribe, type MirrorIndex, type OrgSettings, type SObjectSchema, type SourceFolder } from '@napex/mirror';
import type { CustomMetadataRecord, OrgSchema, SObjectDescribe, SeedRecord } from '@napex/plugin-api';
import { builtInObjectPermissions, projectSchema, setupRecords, variantRecordTypes, withRunningUser } from '@napex/project';
import { RUNNING_USER_ID, readSetupRecords } from '@napex/stdlib';

/** The API version the conformance org, and so every recording, is at. */
export const CONFORMANCE_API_VERSION = '68.0';

/** The scratch org's deployed source: its custom objects, rules, labels and custom metadata. */
export const ORG_SOURCE_DIR = fileURLToPath(new URL('../org/main', import.meta.url));
/** Source only a variant's org deploys, `<variant>/default/...`: it needs something that variant has and the default org lacks. */
const VARIANT_SOURCE_DIR = fileURLToPath(new URL('../org/variant-source', import.meta.url));
/**
 * What the scratch org has that neither the standard schema nor its source holds, as files read from the org (README in org/): `org-assigned.json` the
 * key prefixes, record type Ids and hidden fields the org gave its source's components (the project schema derives the rest of a custom object's describe
 * from source, docs/explanation/design/project.md); `objects/` the describes of what the org has beyond that: OpportunityLineItemSchedule and the schedule fields of Product2
 * and OpportunityLineItem (its org has product schedules on, the standard schema's off), the managed package's custom metadata type, and Sb_Formula__c,
 * whose field order is the org's creation order; `customMetadata/` the custom metadata records with their Ids; `records/` its setup records, with
 * `variants/<variant>/records/` replacing the ones of that name; `org.json`.
 */
const ORG_DATA_DIR = fileURLToPath(new URL('../org-data', import.meta.url));

/** What the scratch org assigned to its source's components, which source cannot say: key prefixes, record type Ids, fields its running user cannot see. */
const ORG_ASSIGNED = JSON.parse(readFileSync(join(ORG_DATA_DIR, 'org-assigned.json'), 'utf8')) as { keyPrefixes: Record<string, string>; recordTypeIds: Record<string, string>; hiddenFields: string[] };
const KEY_PREFIXES: Record<string, string> = Object.fromEntries(Object.entries(ORG_ASSIGNED.keyPrefixes).map(([n, p]) => [n.toLowerCase(), p]));

/** `o` with the org's own Ids for its record types and the fields hidden from the running user marked. */
function withOrgAssigned(o: SObjectDescribe): SObjectDescribe {
  const recordTypes = o.recordTypes?.map((r) => ({ ...r, ...(ORG_ASSIGNED.recordTypeIds[`${o.name}.${r.developerName}`] && { id: ORG_ASSIGNED.recordTypeIds[`${o.name}.${r.developerName}`] }) }));
  const fields = o.fields.map((f) => (ORG_ASSIGNED.hiddenFields.includes(`${o.name}.${f.name}`) ? { ...f, hidden: true as const } : f));
  return { ...o, ...(recordTypes && { recordTypes }), fields };
}

/** The permission sets the scratch org's running user holds, as its PermissionSetAssignment rows list them: what record types it is assigned (case dml/503). */
const RUNNING_USER_SETS = [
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
];

/** The source folders of a variant's org: what every org deploys, and what only this variant's does. */
export function sourceFolders(variant: string): SourceFolder[] {
  const own = join(VARIANT_SOURCE_DIR, variant);
  return [ORG_SOURCE_DIR, ...(existsSync(own) ? [own] : [])].map((path) => ({ tree: diskTree(path) }));
}

/** The names of every class in the cases, as a project's source classes are: `Invalid type` is a name in none of the platform's types, the objects and these. */
function caseClassNames(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) caseClassNames(p, out);
    else if (name.endsWith('.cls')) out.push(basename(name, '.cls'));
  }
  return out;
}

const filesOf = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -'.json'.length)) : []);

/** The org data of a variant, one file per object, custom metadata type and setup object; it holds only what the standard schema does not. */
function orgData(variant: string): MirrorStore {
  const own = join(ORG_DATA_DIR, 'variants', variant);
  const records = new Map([...filesOf(join(ORG_DATA_DIR, 'records')).map((n) => [n, join(ORG_DATA_DIR, 'records', `${n}.json`)] as const), ...filesOf(join(own, 'records')).map((n) => [n, join(own, 'records', `${n}.json`)] as const)]);
  const object = (n: string) => JSON.parse(readFileSync(join(ORG_DATA_DIR, 'objects', `${n}.json`), 'utf8')) as { name: string; keyPrefix?: string; custom?: boolean };
  const org = JSON.parse(readFileSync(join(ORG_DATA_DIR, 'org.json'), 'utf8')) as Pick<MirrorIndex, 'orgDomain' | 'runningUser'>;
  const index: MirrorIndex = {
    from: { org: 'sandbar-conformance', apiVersion: CONFORMANCE_API_VERSION },
    builtAt: '',
    complete: false,
    objects: filesOf(join(ORG_DATA_DIR, 'objects')).map((n) => ({ name: n, ...(object(n).keyPrefix && { keyPrefix: object(n).keyPrefix }), ...(object(n).custom && { custom: true }) })),
    customMetadata: filesOf(join(ORG_DATA_DIR, 'customMetadata')),
    records: [...records.keys()].sort(),
    ...org,
  };
  const read = <T>(file: string | undefined): T | undefined => (file && existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : undefined);
  return new MirrorStore(index, {
    object: (n) => read<SObjectSchema>(join(ORG_DATA_DIR, 'objects', `${n}.json`)),
    customMetadata: (type) => read<CustomMetadataRecord[]>(join(ORG_DATA_DIR, 'customMetadata', `${type}.json`)),
    records: (sobject) => read<CustomMetadataRecord[]>(records.get(sobject)),
  });
}

/** The schema and setup records of a variant's org, with the settings a case switched. */
export function scratchSchema(variant: string, classesDir: string, settings: Partial<OrgSettings> = {}): { org: OrgSchema; setup: SeedRecord[] } {
  const standard = openStandardSchema(CONFORMANCE_API_VERSION, variant);
  const { schema } = projectSchema(standard, { sourceFolders: sourceFolders(variant), classNames: caseClassNames(classesDir), settings: { ...standard.orgSettings(), ...settings }, variantRecordTypes: variantRecordTypes(variant), permissionSets: RUNNING_USER_SETS });
  const data = orgData(variant);
  const recordTypes = data.setupRecords(RUNNING_USER_ID).filter((s) => s.sobject === 'RecordType').flatMap((s) => s.rows);
  const built = new Map<string, SObjectDescribe | undefined>();
  const sobject = (name: string) => {
    const key = name.toLowerCase();
    if (!built.has(key)) {
      const described = data.object(name);
      const own = schema.sobject(name);
      // The org's describe, with the rules of source on it (docs/explanation/design/project.md).
      const o = described && own ? rulesOnDescribe(described, own as SObjectSchema) : (described ?? own);
      // The key prefix the org assigned its object, which source cannot say: the recordings show it in every Id.
      const prefix = KEY_PREFIXES[key];
      built.set(key, o && withOrgRecordTypeIds(withOrgAssigned(prefix ? { ...o, keyPrefix: prefix } : o), recordTypes));
    }
    return built.get(key);
  };
  const org: OrgSchema = {
    ...schema,
    // The recordings are of a user who cannot see some fields: anonymous Apex does not see them either.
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
  return { org, setup: readSetupRecords([...exported, ...rowsOnlyInSource(fromSource), ...conformanceGrants(exported, fromSource), profileGrants(exported)], (n) => org.sobject(n)) };
}

/** A record type read from source takes the Id of the org's row of it, which source cannot say: a record's RecordTypeId then finds that row. */
function withOrgRecordTypeIds(o: SObjectDescribe, rows: readonly CustomMetadataRecord[]): SObjectDescribe {
  const idOfType = (developerName: string) => rows.find((r) => r.SobjectType === o.name && r.DeveloperName === developerName)?.Id;
  if (!o.recordTypes) return o;
  return { ...o, recordTypes: o.recordTypes.map((r) => ({ ...r, ...(!r.master && typeof idOfType(r.developerName) === 'string' && { id: idOfType(r.developerName) as string }) })) };
}

/** The ObjectPermissions of the org's own profiles on their exported sets, which the export lists none of: the rows a project's run has (case soql/277). */
function profileGrants(exported: { sobject: string; rows: CustomMetadataRecord[] }[]): { sobject: string; rows: CustomMetadataRecord[] } {
  const of = (sobject: string) => (exported.find((s) => s.sobject === sobject)?.rows ?? []) as unknown as Record<string, unknown>[];
  const profiles = new Map(of('Profile').map((p) => [p.Id, String(p.Name)]));
  const sets = of('PermissionSet').filter((s) => s.IsOwnedByProfile === true && s.IsCustom === false);
  const rows = sets.flatMap((s) => builtInObjectPermissions(profiles.get(s.ProfileId) ?? '', String(s.Id))).map((r, i) => ({ Id: `110SB3${String(i + 1).padStart(9, '0')}`, ...r }));
  return { sobject: 'ObjectPermissions', rows: rows as unknown as CustomMetadataRecord[] };
}

/** The rows of `main/` which the org-data export lacks: read by the project's own reader, so that a case checks it (cases messaging/152, soql/317). */
function rowsOnlyInSource(fromSource: ReturnType<typeof setupRecords>): { sobject: string; rows: CustomMetadataRecord[] }[] {
  const sobjects = [
    'Folder',
    'StaticResource',
  ];
  return fromSource.filter((s) => sobjects.includes(s.sobject)).map((s) => ({ sobject: s.sobject, rows: s.rows as CustomMetadataRecord[] }));
}

/**
 * The permission sets whose object and field permissions come from source, as the org-data export lists none of them: Sb_Conformance, which the scratch org's running user holds
 * (docs/explanation/design/access.md), and Sb_RecordTypeDefaults, which a case gives its own users (tests/Tst_RecordTypeDefaultLanguage).
 */
const GRANTS_FROM_SOURCE = [
  'Sb_Conformance',
  'Sb_RecordTypeDefaults',
];

/** The grants of those sets, put on the exported set of each name, so that saves and queries in user mode pass as in the recordings. */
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
