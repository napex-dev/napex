// The project schema: the standard schema's objects with the source's objects, fields, picklists, record types and custom metadata records on top (docs/explanation/design/project.md).

import { acrossFolders, layerFolders, layerOnStandard, schemaFromSource, platformApexTypes, sourceObjectNames, TypeNames, type FolderContents, type SchemaStore, type OrgSettings, type SObjectSchema, type SourceFolder } from '@napex/schema';
import { readRecordTypeVisibility, withRecordTypeAccess } from './source/profile-record-types.ts';
import { implicitObjects, keyPrefixes, orgTargets, recordTypeRows, withFeatureWritable, withMaster, withMiddleName, withOrgTargets, withShareCascade, withCustomMetadataIds, withPlatformChildren, withRecordTypeIds, type OrgTargets } from './org-shape.ts';
import type { SetupSet } from '../setup/index.ts';
import { readCachePartitions } from './source/cache-partitions.ts';
import type { OrgSchema, RecordType } from '@napex/apex-model';

const DEFAULT_ORG_DOMAIN = 'napex.my.salesforce.com';

export interface SchemaOptions {
  sourceFolders: SourceFolder[];
  ownNamespace?: string;
  classNames?: string[];
  settings?: OrgSettings;
  variantRecordTypes?: Record<string, RecordType[]>;
  permissionSets?: readonly string[];
  middleNames?: boolean;
  keyPrefixes?: Record<string, string>;
}

export interface ProjectSchema {
  schema: OrgSchema;
  missingStandard: string[];
  recordTypeRows: SetupSet['rows'];
}

export function projectSchema(standard: SchemaStore, opts: SchemaOptions): ProjectSchema {
  const { sourceFolders, ownNamespace, classNames = [], settings = standard.orgSettings(), variantRecordTypes = {}, middleNames = false, keyPrefixes: given = {} } = opts;
  const sourceNames = new Set<string>();
  const installed = new Map<string, string>();
  const folders: FolderContents[] = [];
  const existing = sourceFolders.filter((f) => f.tree.exists);
  const across = acrossFolders(existing);
  for (const { tree, namespace } of existing) {
    folders.push({ ...schemaFromSource(tree, namespace, across), cachePartitions: readCachePartitions(tree, namespace) });
    const bare = sourceObjectNames(tree);
    const named = sourceObjectNames(tree, namespace);
    bare.forEach((name, i) => {
      sourceNames.add(name.toLowerCase());
      sourceNames.add(named[i]!.toLowerCase());
      if (named[i] !== name) installed.set(name.toLowerCase(), named[i]!.toLowerCase());
    });
  }
  const { objects: source, customMetadata, cachePartitions } = layerFolders(folders);
  const inStandard = (name: string) => standard.objectName(name) !== undefined;
  const missingStandard = [...source.values()].filter((o) => !o.name.includes('__') && !inStandard(o.name)).map((o) => o.name).sort();
  const missingStandardNames = new Set(missingStandard.map((n) => n.toLowerCase()));
  const namespaces = sourceFolders.flatMap((f) => (f.namespace ? [f.namespace.toLowerCase()] : []));
  for (const o of implicitObjects([...source.values()])) {
    source.set(o.name.toLowerCase(), o);
    sourceNames.add(o.name.toLowerCase());
    const ns = namespaces.find((n) => o.name.toLowerCase().startsWith(`${n}__`));
    const bare = ns && o.name.slice(ns.length + 2).toLowerCase();
    if (bare && !source.has(bare)) installed.set(bare, o.name.toLowerCase());
  }
  if (ownNamespace) {
    for (const o of source.values()) {
      if (o.name.split('__').length !== 2) continue;
      installed.set(`${ownNamespace}__${o.name}`.toLowerCase(), o.name.toLowerCase());
      sourceNames.add(`${ownNamespace}__${o.name}`.toLowerCase());
    }
  }
  const targets = orgTargets([...source.values()]);
  const standardPrefixes = standard.index.objects.flatMap((o) => (o.keyPrefix ? [o.keyPrefix] : []));
  const named = new Map(Object.entries(given).map(([n, p]) => [n.toLowerCase(), p]));
  const prefixes = new Map([...keyPrefixes([...source.values()].filter((o) => o.name.includes('__') && !/__share$/i.test(o.name) && !inStandard(o.name) && !named.has(o.name.toLowerCase())), [...standardPrefixes, ...named.values()]), ...named]);
  const merged = new Map<string, SObjectSchema | undefined>();
  const visibility = readRecordTypeVisibility(sourceFolders);
  const sobject = (name: string): SObjectSchema | undefined => {
    const key = source.has(name.toLowerCase()) ? name.toLowerCase() : (installed.get(name.toLowerCase()) ?? name.toLowerCase());
    if (!merged.has(key)) {
      const own = standard.sobject(key);
      const typed = own && key in variantRecordTypes ? { ...own, recordTypes: [...(own.recordTypes ?? []), ...variantRecordTypes[key]!] } : own;
      const base = typed && middleNames ? withMiddleName(typed) : typed;
      const src = source.get(key);
      const layered = base && src ? layerOnStandard(base, src) : (base ?? src);
      const orgShaped = layered && withOrgShape({ ...layered, ...(ownNamespace && { ownNamespace }) }, prefixes.get(key), targets);
      const shaped = orgShaped && withRecordTypeAccess(orgShaped, src?.recordTypes, visibility, opts.permissionSets ?? []);
      merged.set(key, shaped && !base && missingStandardNames.has(key) ? { ...shaped, missingFromStandard: true } : shaped);
    }
    return merged.get(key);
  };
  const platform = 'standard' in standard.index.from ? platformApexTypes(standard.index.from.apiVersion) : undefined;
  const types = new TypeNames([...standard.sobjectNames(), ...sourceNames], platform && { platform, classes: classNames }, platform !== undefined);
  let names: readonly string[] | undefined;
  const schema: OrgSchema = {
    mayBeType: (name) => types.mayExist(name),
    sobject,
    sobjectNames: () => (names ??= [...new Set([...standard.sobjectNames(), ...[...source.values()].map((o) => o.name)])]),
    sobjectByKeyPrefix: (prefix) => {
      const own = [...prefixes].find(([, p]) => p === prefix);
      return own ? sobject(own[0]) : standard.sobjectByKeyPrefix(prefix);
    },
    customMetadata: (type) => {
      const key = installed.get(type.toLowerCase()) ?? type.toLowerCase();
      const records = customMetadata.get(key) ?? [];
      const prefix = sobject(type)?.keyPrefix;
      return prefix ? withCustomMetadataIds(key, prefix, records) : records;
    },
    orgDomain: () => DEFAULT_ORG_DOMAIN,
    cachePartitions: () => cachePartitions,
    orgSettings: () => settings,
  };
  const typed = [...new Set([...source.values()].map((o) => o.name).concat(Object.keys(variantRecordTypes)))].map((n) => sobject(n)).filter((o): o is SObjectSchema => !!o?.recordTypes);
  return { schema, missingStandard, recordTypeRows: typed.flatMap((o) => recordTypeRows(o)) };
}

function withOrgShape(o: SObjectSchema, keyPrefix: string | undefined, targets: OrgTargets): SObjectSchema {
  const recordTypes = withMaster(o.name, withRecordTypeIds(o.name, o.recordTypes));
  const shaped: SObjectSchema = { ...o, ...(keyPrefix && { keyPrefix }), ...(recordTypes && { recordTypes }), childRelationships: withPlatformChildren(o, o.childRelationships), fields: withShareCascade(o.name, withFeatureWritable(o.name, withOrgTargets(o.name, o.fields, targets))) };
  if (/__c$/i.test(o.name) && !o.customSetting && !o.partial) delete shaped.partialChildren;
  return shaped;
}

