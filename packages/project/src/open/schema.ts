// The project schema: the standard schema's objects with the source's objects, fields, picklists, record types and custom metadata records on top (docs/explanation/design/project.md).

import { acrossFolders, layerFolders, layerOnStandard, schemaFromSource, platformApexTypes, platformMethods, sourceObjectNames, TypeNames, type FolderContents, type SchemaStore, type OrgSettings, type SObjectSchema, type SourceFolder } from '@napex/schema';
import { readRecordTypeVisibility, withRecordTypeAccess } from './source/profile-record-types.ts';
import { implicitObjects, unsettledShares, keyPrefixes, orgTargets, recordTypeRows, withFeatureWritable, withMaster, withNameParts, withOrgTargets, withShareCascade, withCustomMetadataIds, withPlatformChildren, withMetadataChildren, platformParentChildren, withRecordTypeIds, type OrgTargets } from './org-shape.ts';
import type { SetupSet } from '../setup/index.ts';
import { readCachePartitions } from './source/cache-partitions.ts';
import { NotImplementedError, spellingsWithin, unbuiltAutomationsOf, type OrgSchema, type RecordType, type SObjectLookup } from '@napex/apex-model';

const DEFAULT_ORG_DOMAIN = 'napex.my.salesforce.com';

export interface SchemaOptions {
  sourceFolders: SourceFolder[];
  ownNamespace?: string;
  classNames?: string[];
  settings?: OrgSettings;
  variantRecordTypes?: Record<string, RecordType[]>;
  permissionSets?: readonly string[];
  keyPrefixes?: Record<string, string>;
}

export interface ProjectSchema {
  schema: OrgSchema;
  missingStandard: string[];
  recordTypeRows: SetupSet['rows'];
  unbuiltAutomations: string[];
  packaged: { object: SObjectSchema; fields: SObjectSchema['fields']; own: boolean }[];
}

export function projectSchema(standard: SchemaStore, opts: SchemaOptions): ProjectSchema {
  const { sourceFolders, ownNamespace, classNames = [], settings = standard.orgSettings(), variantRecordTypes = {}, keyPrefixes: given = {} } = opts;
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
  const shareCause = () => standard.sobject('AccountShare')!.fields.find((f) => f.name === 'RowCause')!;
  for (const o of implicitObjects([...source.values()], shareCause)) {
    source.set(o.name.toLowerCase(), o);
    sourceNames.add(o.name.toLowerCase());
    const ns = namespaces.find((n) => o.name.toLowerCase().startsWith(`${n}__`));
    const bare = ns && o.name.slice(ns.length + 2).toLowerCase();
    if (bare && !source.has(bare)) installed.set(bare, o.name.toLowerCase());
  }
  const unsettled = unsettledShares([...source.values()]);
  if (ownNamespace) {
    for (const o of source.values()) {
      for (const spelling of spellingsWithin(ownNamespace, o.name).map((name) => name.toLowerCase())) {
        if (source.has(spelling)) continue;
        installed.set(spelling, o.name.toLowerCase());
        sourceNames.add(spelling);
      }
    }
  }
  const packagedNames = new Map<string, { fields: Set<string>; own: boolean }>();
  for (const folder of folders) {
    const prefix = folder.namespace && folder.namespace !== ownNamespace ? `${folder.namespace}__`.toLowerCase() : undefined;
    if (!prefix) continue;
    for (const o of folder.objects.values()) {
      const found = packagedNames.get(o.name.toLowerCase()) ?? { fields: new Set<string>(), own: false };
      found.own ||= o.name.toLowerCase().startsWith(prefix);
      for (const f of o.fields) if (f.name.toLowerCase().startsWith(prefix)) found.fields.add(f.name.toLowerCase());
      packagedNames.set(o.name.toLowerCase(), found);
    }
  }
  const packaged = [...packagedNames].flatMap(([key, { fields, own }]) => {
    const object = source.get(key);
    return object ? [{ object, fields: object.fields.filter((f) => fields.has(f.name.toLowerCase())), own }] : [];
  });
  const targets = orgTargets([...source.values()]);
  const standardPrefixes = standard.index.objects.flatMap((o) => (o.keyPrefix ? [o.keyPrefix] : []));
  const named = new Map(Object.entries(given).map(([n, p]) => [n.toLowerCase(), p]));
  const prefixes = new Map([...keyPrefixes([...source.values()].filter((o) => o.name.includes('__') && !/__share$/i.test(o.name) && !inStandard(o.name) && !named.has(o.name.toLowerCase())), [...standardPrefixes, ...named.values()]), ...named]);
  const merged = new Map<string, SObjectSchema | undefined>();
  const audited = [...source.values()].filter((o) => /__[ce]$/i.test(o.name) && !inStandard(o.name));
  const withCustomChildren = (o: SObjectSchema): SObjectSchema => {
    const have = new Set((o.childRelationships ?? []).map((c) => `${c.childSObject}.${c.field}`.toLowerCase()));
    const added = platformParentChildren(o.name, audited).filter((c) => !have.has(`${c.childSObject}.${c.field}`.toLowerCase()));
    return added.length ? { ...o, childRelationships: [...(o.childRelationships ?? []), ...added] } : o;
  };
  const visibility = readRecordTypeVisibility(sourceFolders);
  const listed = (name: string): SObjectSchema | undefined => {
    const key = source.has(name.toLowerCase()) ? name.toLowerCase() : (installed.get(name.toLowerCase()) ?? name.toLowerCase());
    if (!merged.has(key)) {
      const own = standard.sobject(key);
      const typed = own && key in variantRecordTypes ? { ...own, recordTypes: [...(own.recordTypes ?? []), ...variantRecordTypes[key]!] } : own;
      const base = typed && withNameParts(typed, settings);
      const src = source.get(key);
      const layered = base && src ? layerOnStandard(base, src) : (base ?? src);
      const orgShaped = layered && withOrgShape({ ...layered, ...(ownNamespace && { ownNamespace }) }, prefixes.get(key), targets, !!own);
      const shaped = orgShaped && withCustomChildren(withRecordTypeAccess(orgShaped, src?.recordTypes, visibility, opts.permissionSets ?? []));
      merged.set(key, shaped && !base && missingStandardNames.has(key) ? { ...shaped, missingFromStandard: true } : shaped);
    }
    return merged.get(key);
  };
  const unlisted = (name: string): SObjectSchema | undefined => {
    const own = standard.sobject(name, { unlisted: true });
    return own && { ...own, fields: withOrgTargets(own.name, own.fields, targets) };
  };
  const sobject = (name: string, opts?: SObjectLookup): SObjectSchema | undefined => {
    const parent = unsettled.get(name.toLowerCase());
    if (parent) throw new NotImplementedError(`the share object of ${parent}, whose object file states no sharingModel`, undefined, 'project-data');
    return listed(name) ?? (opts?.unlisted ? unlisted(name) : undefined);
  };
  const platform = 'standard' in standard.index.from ? platformApexTypes(standard.index.from.apiVersion) : undefined;
  const types = new TypeNames([...standard.sobjectNames(), ...sourceNames], platform && { platform, classes: classNames }, platform !== undefined);
  let methods: ReturnType<typeof platformMethods> | undefined;
  let names: readonly string[] | undefined;
  const schema: OrgSchema = {
    mayBeType: (name) => types.mayExist(name),
    platformMethod: (type, name) => {
      methods ??= 'standard' in standard.index.from ? platformMethods(standard.index.from.apiVersion) : {};
      return methods[type.toLowerCase()]?.[name.toLowerCase()];
    },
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
    standardLabels: (language) => standard.standardLabels(language),
    orgSettings: () => settings,
  };
  const typed = [...new Set([...source.values()].map((o) => o.name).concat(Object.keys(variantRecordTypes)))].map((n) => sobject(n)).filter((o): o is SObjectSchema => !!o?.recordTypes);
  return { schema, missingStandard, packaged, recordTypeRows: typed.flatMap((o) => recordTypeRows(o)), unbuiltAutomations: [...source.values()].flatMap(unbuiltAutomationsOf).sort() };
}

function withOrgShape(o: SObjectSchema, keyPrefix: string | undefined, targets: OrgTargets, standard: boolean): SObjectSchema {
  const recordTypes = withMaster(o.name, withRecordTypeIds(o.name, o.recordTypes), standard);
  const shaped: SObjectSchema = { ...o, ...(keyPrefix && { keyPrefix }), ...(recordTypes && { recordTypes }), childRelationships: withMetadataChildren(o, withPlatformChildren(o, o.childRelationships)), fields: withShareCascade(o.name, withFeatureWritable(o.name, withOrgTargets(o.name, o.fields, targets))) };
  if (/__(c|mdt)$/i.test(o.name) && !o.customSetting && !o.partial) delete shaped.partialChildren;
  return shaped;
}

