// The standard schema: every standard object and field of an org variant at an API version, committed compressed with a manifest, and opened as a MirrorStore (docs/explanation/design/project.md). No customer metadata (docs/explanation/design/principles.md).

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { ChildRelationship } from '@napex/plugin-api';
import { compact, type ApexTypeNames, type FieldSchema, type Mirror, type MirrorIndex, type SObjectSchema } from './format.ts';
import { MirrorStore } from './store.ts';
import { withPlatformRollups } from './rollups.ts';
import { storedSettings, type OrgSettings } from './settings.ts';

/** Where the artifacts are committed: `<variant>/v<apiVersion>.json.gz` and `<variant>/v<apiVersion>.manifest.json`. */
export const STANDARD_DIR = fileURLToPath(new URL('../standard', import.meta.url));

/** The manifest a reviewer diffs when the schema is built again: what the artifact holds, by object. */
export interface StandardManifest {
  variant: string;
  apiVersion: string;
  builtAt: string;
  /** The org settings of the variant's org. */
  settings: Partial<Record<string, boolean>>;
  objects: { name: string; fields: number }[];
}

/** The artifact: the settings and the objects, as one compressed JSON document. */
interface Artifact {
  settings: Partial<Record<string, boolean>>;
  objects: SObjectSchema[];
}

/** The artifact and manifest paths of a variant at an API version, under the standard folder. */
export function standardSchemaFiles(apiVersion: string, variant: string): { artifact: string; manifest: string } {
  return { artifact: join(variant, `v${apiVersion}.json.gz`), manifest: join(variant, `v${apiVersion}.manifest.json`) };
}

const isCustomName = (name: string) => name.includes('__');

/** Picklists whose values the describe fills from the org it was read from: its users' email addresses and its hostname (docs/explanation/design/principles.md). */
const ORG_PICKLISTS = new Set(['EmailMessage.ValidatedFromAddress', 'OutgoingEmail.ValidatedFromAddress', 'ManagedContentChannel.Domain']);

/** The standard part of an object: no custom fields or relationships to custom objects, and none of the org's own values, record types or rules; the Master record type stays, which says the object has record types. */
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

/**
 * Writes the standard schema of a variant from a mirror built from its org: the standard objects only, as one compressed artifact and a
 * manifest, under `dir`. The same schema gives the same artifact bytes.
 */
export function buildStandardSchema(mirror: Mirror, variant: string, dir = STANDARD_DIR, builtAt = new Date()): { manifest: StandardManifest } {
  if (!('org' in mirror.from)) throw new Error('the standard schema is built from an org mirror');
  const apiVersion = mirror.from.apiVersion;
  const objects = mirror.objects
    .filter((o) => !o.custom && !o.customSetting && !isCustomName(o.name))
    .map(standardPart)
    .sort((a, b) => a.name.localeCompare(b.name));
  const settings = mirror.settings ? storedSettings(mirror.settings) : {};
  const files = standardSchemaFiles(apiVersion, variant);
  mkdirSync(dirname(join(dir, files.artifact)), { recursive: true });
  const artifact: Artifact = { settings, objects };
  writeFileSync(join(dir, files.artifact), gzipSync(JSON.stringify(artifact), { level: 9 }));
  // The platform's type names are the same in every variant of an API version.
  if (mirror.apexTypes) writeFileSync(join(dir, platformTypesFile(apiVersion)), gzipSync(JSON.stringify(mirror.apexTypes.platform), { level: 9 }));
  const manifest: StandardManifest = { variant, apiVersion, builtAt: builtAt.toISOString(), settings, objects: objects.map((o) => ({ name: o.name, fields: o.fields.length })) };
  writeFileSync(join(dir, files.manifest), `${JSON.stringify(manifest, null, 2)}\n`);
  return { manifest };
}

const platformTypesFile = (apiVersion: string) => `platform-types-v${apiVersion}.json.gz`;

/** The platform's Apex type names at an API version, by namespace (`Messaging` to `SingleEmailMessage`); they ship with the standard schema, not with an org. undefined when there is no list for the version. */
export function platformApexTypes(apiVersion: string, dir = STANDARD_DIR): ApexTypeNames['platform'] | undefined {
  const file = join(dir, platformTypesFile(apiVersion));
  return existsSync(file) ? (JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as ApexTypeNames['platform']) : undefined;
}

/** The API versions a variant has a standard schema for, ascending. */
function versionsOf(variant: string, dir: string): string[] {
  const folder = join(dir, variant);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .flatMap((f) => /^v(.+)\.json\.gz$/.exec(f)?.[1] ?? [])
    .sort((a, b) => Number(a) - Number(b));
}

/** The standard schema of a variant for the API version, or the closest one it has (the older on a tie), with what to tell the user when that is not the one asked for. Throws when the variant has none. */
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

/** The default org's setup records that ship with the standard schema (profiles, the default group), by SObject name. Every variant has the same ones. */
export function standardSetupRecords(dir = STANDARD_DIR): Record<string, Record<string, string | number | boolean | null>[]> {
  return JSON.parse(readFileSync(join(dir, 'default', 'setup-records.json'), 'utf8'));
}

/**
 * Variants of the conformance org that an org feature makes and no setting changes (`platform-cache`: Platform Cache capacity; `private-defaults`: the
 * org-wide defaults of Account, Opportunity, Case and Lead, which a project's source states and `variant-source/` holds): their standard schema is the default's.
 */
const FEATURE_VARIANTS = ['platform-cache', 'private-defaults'];
const schemaVariantOf = (variant: string): string => (FEATURE_VARIANTS.includes(variant) ? 'default' : variant);

/**
 * The standard objects with the overlay's over them: describes the conformance scratch org cannot give (`overlay-v<apiVersion>.json`,
 * whose `source` names where they came from, docs/explanation/design/principles.md). An overlay object replaces the object of its name, or is added.
 * `children` adds child relationships to an object the schema has, for a child object the overlay adds (`RecordType.Localization`), and
 * `fields` replaces a field of such an object with the one the org describes (`Contact.GenderIdentity`).
 */
function withOverlay(objects: SObjectSchema[], dir: string, apiVersion: string): SObjectSchema[] {
  const file = join(dir, `overlay-v${apiVersion}.json`);
  if (!existsSync(file)) return objects;
  const overlay = JSON.parse(readFileSync(file, 'utf8')) as { objects: SObjectSchema[]; children?: { object: string; relationship: ChildRelationship }[]; fields?: { object: string; field: SObjectSchema['fields'][number] }[] };
  const names = new Set(overlay.objects.map((o) => o.name));
  const parents = new Map<string, ChildRelationship[]>();
  for (const { object, relationship } of overlay.children ?? []) parents.set(object, [...(parents.get(object) ?? []), relationship]);
  const described = (o: SObjectSchema): SObjectSchema => ({ ...o, fields: o.fields.map((f) => overlay.fields?.find((x) => x.object === o.name && x.field.name === f.name)?.field ?? f) });
  const patched = new Set(overlay.fields?.map((f) => f.object));
  const kept = objects.filter((o) => !names.has(o.name)).map((o) => (patched.has(o.name) ? described(o) : o)).map((o) => (parents.has(o.name) ? { ...o, childRelationships: [...(o.childRelationships ?? []), ...parents.get(o.name)!] } : o));
  return [...kept, ...overlay.objects];
}

/** The committed schemas this process has read, by artifact: one takes longer to unpack than most runs take. Nothing changes an object once it is read. */
const opened = new Map<string, Artifact>();

/** The artifact of a schema with the overlay and the platform's roll-ups in it. */
function artifactOf(artifact: string, dir: string, apiVersion: string): Artifact {
  const known = dir === STANDARD_DIR ? opened.get(artifact) : undefined;
  if (known) return known;
  const { settings, objects } = JSON.parse(gunzipSync(readFileSync(join(dir, artifact))).toString('utf8')) as Artifact;
  const read = { settings, objects: withPlatformRollups(withOverlay(objects, dir, apiVersion)) };
  if (dir === STANDARD_DIR) opened.set(artifact, read);
  return read;
}

/** Opens the standard schema of a variant at an API version with no org. It reads like a mirror. */
export function openStandardSchema(apiVersion: string, variant = 'default', dir = STANDARD_DIR): MirrorStore {
  const files = standardSchemaFiles(apiVersion, schemaVariantOf(variant));
  if (!existsSync(join(dir, files.artifact))) {
    const have = versionsOf(schemaVariantOf(variant), dir);
    throw new Error(`no standard schema for API version ${apiVersion} of the ${variant} variant (it has ${have.length ? have.join(', ') : 'none'})`);
  }
  const artifact = artifactOf(files.artifact, dir, apiVersion);
  const manifest = JSON.parse(readFileSync(join(dir, files.manifest), 'utf8')) as StandardManifest;
  const index: MirrorIndex = {
    from: { standard: variant, apiVersion },
    builtAt: manifest.builtAt,
    // The project's own objects are not here: a name that is not in the standard schema may still be an SObject.
    complete: false,
    objects: artifact.objects.map((o) => compact({ name: o.name, keyPrefix: o.keyPrefix })),
    customMetadata: [],
    ...(Object.keys(artifact.settings).length ? { settings: artifact.settings as OrgSettings } : {}),
  };
  const byName = new Map(artifact.objects.map((o) => [o.name, o]));
  return new MirrorStore(index, { object: (name) => byName.get(name) });
}
