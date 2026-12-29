// The standard schema: every standard object and field of an org variant at an API version, committed compressed with a manifest, and opened as a SchemaStore (docs/explanation/design/project.md). No customer metadata (docs/explanation/design/principles.md).

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { ChildRelationship, DescribeFacts, DmlOperation, PlatformMethod } from '@napex/apex-model';
import { compact, type ApexTypeNames, type FieldSchema, type ReadSchema, type SchemaIndex, type SObjectSchema } from './format.ts';
import { SchemaStore } from './store.ts';
import { readStandardLabels } from './standard-labels.ts';
import { withPlatformRollups } from './rollups.ts';
import { storedSettings, type OrgSettings } from './settings.ts';

export const STANDARD_DIR = fileURLToPath(new URL('../standard', import.meta.url));

export interface StandardManifest {
  variant: string;
  apiVersion: string;
  builtAt: string;
  settings: Partial<Record<string, boolean>>;
  objects: { name: string; fields: number }[];
}

interface Artifact {
  objects: SObjectSchema[];
}

interface Opened extends Artifact {
  unlisted: ReadonlyMap<string, SObjectSchema>;
}

export function standardSchemaFiles(apiVersion: string, variant: string): { artifact: string; manifest: string } {
  return { artifact: join(variant, `v${apiVersion}.json.gz`), manifest: join(variant, `v${apiVersion}.manifest.json`) };
}

const isCustomName = (name: string) => name.includes('__');

const ORG_PICKLISTS = new Set(['EmailMessage.ValidatedFromAddress', 'OutgoingEmail.ValidatedFromAddress', 'ManagedContentChannel.Domain']);

function standardPart(o: SObjectSchema): SObjectSchema {
  const fields = o.fields
    .filter((f) => !f.custom && !isCustomName(f.name))
    .map((f): FieldSchema => (f.referenceTo?.some(isCustomName) ? { ...f, referenceTo: f.referenceTo.filter((r) => !isCustomName(r)) } : f))
    .map((f): FieldSchema => {
      if (!ORG_PICKLISTS.has(`${o.name}.${f.name}`)) return f;
      const { picklist: _p, ...own } = f;
      return own;
    });
  const { recordTypes, validationRules: _v, duplicateRules: _d, matchingRules: _m, workflowRules: _w, workflowFieldUpdates: _u, workflowTasks: _t, leadConvertMappings: _l, recordFlows: _f, emailAlerts: _a, childRelationships, ...rest } = o;
  const children = childRelationships?.filter((c) => !isCustomName(c.childSObject) && !isCustomName(c.field));
  const master = recordTypes?.filter((r) => r.master);
  return compact({ ...rest, fields, childRelationships: children, recordTypes: master?.length ? master : undefined });
}

export function buildStandardSchema(read: ReadSchema, variant: string, dir = STANDARD_DIR, builtAt = new Date()): { manifest: StandardManifest } {
  if (!('org' in read.from)) throw new Error('the standard schema is built from a schema read from an org');
  const apiVersion = read.from.apiVersion;
  const objects = read.objects
    .filter((o) => !o.custom && !o.customSetting && !isCustomName(o.name))
    .map(standardPart)
    .sort((a, b) => a.name.localeCompare(b.name));
  const settings = read.settings ? storedSettings(read.settings) : {};
  const files = standardSchemaFiles(apiVersion, variant);
  mkdirSync(dirname(join(dir, files.artifact)), { recursive: true });
  const artifact: Artifact = { objects };
  writeFileSync(join(dir, files.artifact), gzipSync(JSON.stringify(artifact), { level: 9 }));
  if (read.apexTypes) writeFileSync(join(dir, platformTypesFile(apiVersion)), gzipSync(JSON.stringify(read.apexTypes.platform), { level: 9 }));
  const manifest: StandardManifest = { variant, apiVersion, builtAt: builtAt.toISOString(), settings, objects: objects.map((o) => ({ name: o.name, fields: o.fields.length })) };
  writeFileSync(join(dir, files.manifest), `${JSON.stringify(manifest, null, 2)}\n`);
  return { manifest };
}

export const describeFactsFile = (apiVersion: string, variant: string) => join(variant, `describe-facts-v${apiVersion}.json.gz`);

function withDescribeFacts(objects: SObjectSchema[], file: string): SObjectSchema[] {
  if (!existsSync(file)) return objects;
  const facts = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as Record<string, DescribeFacts>;
  return objects.map((o) => (facts[o.name] ? { ...o, describeFacts: facts[o.name]! } : o));
}

export const dmlRefusalsFile = (apiVersion: string, variant: string) => join(variant, `dml-refusals-v${apiVersion}.json`);

function withDmlRefusals(objects: SObjectSchema[], file: string): SObjectSchema[] {
  if (!existsSync(file)) return objects;
  const refused = JSON.parse(readFileSync(file, 'utf8')) as Record<string, DmlOperation[]>;
  return objects.map((o) => (refused[o.name] ? { ...o, refusedDml: refused[o.name]! } : o));
}

export const apexChildrenFile = (apiVersion: string, variant: string) => join(variant, `apex-children-v${apiVersion}.json.gz`);

interface ApexOnly {
  children: Record<string, ChildRelationship[]>;
  objects: SObjectSchema[];
}

function apexOnly(file: string): ApexOnly {
  return existsSync(file) ? (JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as ApexOnly) : { children: {}, objects: [] };
}

const withApexChildren = (objects: SObjectSchema[], { children }: ApexOnly): SObjectSchema[] => objects.map((o) => (children[o.name] ? { ...o, childRelationships: [...(o.childRelationships ?? []), ...children[o.name]!] } : o));

const platformTypesFile = (apiVersion: string) => `platform-types-v${apiVersion}.json.gz`;

export function platformApexTypes(apiVersion: string, dir = STANDARD_DIR): ApexTypeNames['platform'] | undefined {
  const file = join(dir, platformTypesFile(apiVersion));
  return existsSync(file) ? (JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as ApexTypeNames['platform']) : undefined;
}

const platformMethodsFile = (apiVersion: string) => `platform-methods-v${apiVersion}.json.gz`;

export type PlatformMethods = Record<string, Record<string, PlatformMethod>>;

interface DeclaredType {
  methods?: { name: string; isStatic: boolean; argTypes: string[] }[];
}

export function platformMethodsOf(declared: Record<string, Record<string, DeclaredType>>): PlatformMethods {
  const types: PlatformMethods = {};
  for (const [namespace, members] of Object.entries(declared).sort(([a], [b]) => a.localeCompare(b))) {
    if (namespace === 'ConnectApi') continue;
    for (const [type, { methods = [] }] of Object.entries(members)) {
      const named: Record<string, PlatformMethod> = {};
      for (const m of methods) ((named[m.name.toLowerCase()] ??= {})[m.isStatic ? 'static' : 'instance'] ??= []).push(m.argTypes);
      if (methods.length) types[`${namespace}.${type}`.toLowerCase()] = named;
    }
  }
  return types;
}

export function writePlatformMethods(apiVersion: string, methods: PlatformMethods, dir = STANDARD_DIR): void {
  writeFileSync(join(dir, platformMethodsFile(apiVersion)), gzipSync(JSON.stringify(methods), { level: 9 }));
}

export function platformMethods(apiVersion: string, dir = STANDARD_DIR): PlatformMethods {
  const file = join(dir, platformMethodsFile(apiVersion));
  return existsSync(file) ? (JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as PlatformMethods) : {};
}

function versionsOf(variant: string, dir: string): string[] {
  const folder = join(dir, variant);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .flatMap((f) => /^v(.+)\.json\.gz$/.exec(f)?.[1] ?? [])
    .sort((a, b) => Number(a) - Number(b));
}

export function closestStandardVersion(apiVersion: string | undefined, variant = 'default', dir = STANDARD_DIR): { apiVersion: string; note?: string } {
  const have = versionsOf(variant, dir);
  if (!have.length) throw new Error(`no standard schema for the ${variant} variant`);
  if (apiVersion !== undefined && have.includes(apiVersion)) return { apiVersion };
  const latest = have[have.length - 1]!;
  if (apiVersion === undefined || Number.isNaN(Number(apiVersion))) return { apiVersion: latest, note: `no sourceApiVersion in sfdx-project.json: using the standard schema of API version ${latest}` };
  const want = Number(apiVersion);
  const closest = have.reduce((best, v) => (Math.abs(Number(v) - want) < Math.abs(Number(best) - want) ? v : best));
  return { apiVersion: closest, note: `no standard schema for API version ${apiVersion}: using the closest, ${closest}` };
}

export function standardSetupRecords(dir = STANDARD_DIR): Record<string, Record<string, string | number | boolean | null>[]> {
  return JSON.parse(readFileSync(join(dir, 'default', 'setup-records.json'), 'utf8'));
}

const FEATURE_VARIANTS = ['namespaced', 'org-wide-email', 'packaged', 'packaged-admins', 'platform-cache', 'private-defaults'];
const schemaVariantOf = (variant: string): string => (FEATURE_VARIANTS.includes(variant) ? 'default' : variant);

type Junction = Pick<ChildRelationship, 'childSObject' | 'field' | 'junctionIdListNames' | 'junctionReferenceTo'> & { object: string };

function withJunctions(objects: SObjectSchema[], junctions: readonly Junction[]): SObjectSchema[] {
  const held = new Set(junctions.map((j) => j.object));
  const listed = (object: string, r: ChildRelationship): ChildRelationship => {
    const found = junctions.find((j) => j.object === object && j.childSObject === r.childSObject && j.field === r.field);
    return found ? { ...r, junctionIdListNames: found.junctionIdListNames!, junctionReferenceTo: found.junctionReferenceTo! } : r;
  };
  return objects.map((o) => (held.has(o.name) && o.childRelationships ? { ...o, childRelationships: o.childRelationships.map((r) => listed(o.name, r)) } : o));
}

function withOverlay(objects: SObjectSchema[], dir: string, apiVersion: string): SObjectSchema[] {
  const file = join(dir, `overlay-v${apiVersion}.json`);
  if (!existsSync(file)) return objects;
  const overlay = JSON.parse(readFileSync(file, 'utf8')) as { objects: SObjectSchema[]; children?: { object: string; relationship: ChildRelationship }[]; fields?: { object: string; field: SObjectSchema['fields'][number] }[]; junctions?: Junction[] };
  const names = new Set(overlay.objects.map((o) => o.name));
  const parents = new Map<string, ChildRelationship[]>();
  for (const { object, relationship } of overlay.children ?? []) parents.set(object, [...(parents.get(object) ?? []), relationship]);
  const described = (o: SObjectSchema): SObjectSchema => ({ ...o, fields: o.fields.map((f) => overlay.fields?.find((x) => x.object === o.name && x.field.name === f.name)?.field ?? f) });
  const patched = new Set(overlay.fields?.map((f) => f.object));
  const kept = objects.filter((o) => !names.has(o.name)).map((o) => (patched.has(o.name) ? described(o) : o)).map((o) => (parents.has(o.name) ? { ...o, childRelationships: [...(o.childRelationships ?? []), ...parents.get(o.name)!] } : o));
  return [...withJunctions(kept, overlay.junctions ?? []), ...overlay.objects];
}

const opened = new Map<string, Opened>();

function artifactOf(artifact: string, facts: string, children: string, refusals: string, dir: string, apiVersion: string): Opened {
  const known = dir === STANDARD_DIR ? opened.get(artifact) : undefined;
  if (known) return known;
  const { objects } = JSON.parse(gunzipSync(readFileSync(join(dir, artifact))).toString('utf8')) as Artifact;
  const apex = apexOnly(join(dir, children));
  const read = { objects: withDmlRefusals(withDescribeFacts(withPlatformRollups(withApexChildren(withOverlay(objects, dir, apiVersion), apex)), join(dir, facts)), join(dir, refusals)), unlisted: new Map(apex.objects.map((o) => [o.name.toLowerCase(), o])) };
  if (dir === STANDARD_DIR) opened.set(artifact, read);
  return read;
}

export function openStandardSchema(apiVersion: string, variant = 'default', dir = STANDARD_DIR): SchemaStore {
  const files = standardSchemaFiles(apiVersion, schemaVariantOf(variant));
  if (!existsSync(join(dir, files.artifact))) {
    const have = versionsOf(schemaVariantOf(variant), dir);
    throw new Error(`no standard schema for API version ${apiVersion} of the ${variant} variant (it has ${have.length ? have.join(', ') : 'none'})`);
  }
  const artifact = artifactOf(files.artifact, describeFactsFile(apiVersion, schemaVariantOf(variant)), apexChildrenFile(apiVersion, schemaVariantOf(variant)), dmlRefusalsFile(apiVersion, schemaVariantOf(variant)), dir, apiVersion);
  const manifest = JSON.parse(readFileSync(join(dir, files.manifest), 'utf8')) as StandardManifest;
  const index: SchemaIndex = {
    from: { standard: variant, apiVersion },
    builtAt: manifest.builtAt,
    complete: false,
    objects: artifact.objects.map((o) => compact({ name: o.name, keyPrefix: o.keyPrefix })),
    customMetadata: [],
    ...(Object.keys(manifest.settings).length ? { settings: manifest.settings as OrgSettings } : {}),
  };
  const byName = new Map(artifact.objects.map((o) => [o.name, o]));
  return new SchemaStore(index, { object: (name) => byName.get(name), unlisted: (name) => artifact.unlisted.get(name.toLowerCase()), labels: (language) => readStandardLabels(apiVersion, language, dir) });
}
