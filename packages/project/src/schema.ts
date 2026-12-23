// The project schema: the standard schema's objects with the source's objects, fields, picklists, record types and custom metadata records on top (docs/explanation/design/project.md).

import { acrossFolders, layerFolders, layerOnStandard, mirrorFromSource, platformApexTypes, sourceObjectNames, TypeNames, type FolderContents, type MirrorStore, type OrgSettings, type SObjectSchema, type SourceFolder } from '@napex/mirror';
import { readAssignedRecordTypes, readProfileRecordTypeDefaults, withAssignment, withProfileDefault } from './profile-record-types.ts';
import { implicitObjects, keyPrefixes, orgTargets, recordTypeRows, withFeatureWritable, withMaster, withMiddleName, withOrgTargets, withShareCascade, withCustomMetadataIds, withPlatformChildren, withRecordTypeIds, type OrgTargets } from './org-shape.ts';
import type { SetupSet } from './setup.ts';
import { readCachePartitions } from './cache-partitions.ts';
import type { OrgSchema, RecordType } from '@napex/plugin-api';

/** The domain `Url.getOrgDomainUrl()` answers when the project names none: an org's own is unknowable from source. */
export const DEFAULT_ORG_DOMAIN = 'napex.my.salesforce.com';

export interface SchemaOptions {
  /** The source folders, in the order they would be deployed (docs/explanation/design/project.md). A library's code names its objects bare, the org names them `ns__Name__c`. */
  sourceFolders: SourceFolder[];
  /** The namespace of the project's own package (`namespace` in sfdx-project.json): its source names its members bare, and its code may write them with the prefix too. */
  ownNamespace?: string;
  /** The names of the source's classes: what `Invalid type` is checked against. */
  classNames?: string[];
  /** The org settings of the run; the standard schema's when not given. */
  settings?: OrgSettings;
  /** The record types a variant's org has of itself (the standard schema has none but Master), by lowercase object name. */
  variantRecordTypes?: Record<string, RecordType[]>;
  /** The permission sets the running user holds, whose record types are assigned besides the Admin profile's. */
  permissionSets?: readonly string[];
  /** The org has middle names on: Contact, Lead and User have MiddleName. */
  middleNames?: boolean;
  /** The key prefixes the org assigned to custom objects, by object name: source cannot say them, and a record Id typed in source (a flow's formula) carries one. */
  keyPrefixes?: Record<string, string>;
}

export interface ProjectSchema {
  schema: OrgSchema;
  /** The standard objects the source customizes that the standard schema lacks. */
  missingStandard: string[];
  /** The RecordType rows of the schema's record types. */
  recordTypeRows: SetupSet['rows'];
}

/** The project schema of the standard schema and the source folders. */
export function projectSchema(standard: MirrorStore, opts: SchemaOptions): ProjectSchema {
  const { sourceFolders, ownNamespace, classNames = [], settings = standard.orgSettings(), variantRecordTypes = {}, middleNames = false, keyPrefixes: given = {} } = opts;
  const sourceNames = new Set<string>();
  /** The bare name of an object of a library, to the name the org gives it: `Setting__mdt` to `lib__Setting__mdt`. */
  const installed = new Map<string, string>();
  const folders: FolderContents[] = [];
  const existing = sourceFolders.filter((f) => f.tree.exists);
  const across = acrossFolders(existing);
  for (const { tree, namespace } of existing) {
    folders.push({ ...mirrorFromSource(tree, namespace, across), cachePartitions: readCachePartitions(tree, namespace) });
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
  // The History and Share objects the org makes for the source's custom objects.
  const namespaces = sourceFolders.flatMap((f) => (f.namespace ? [f.namespace.toLowerCase()] : []));
  for (const o of implicitObjects([...source.values()])) {
    source.set(o.name.toLowerCase(), o);
    sourceNames.add(o.name.toLowerCase());
    // A library's own code names its History and Share objects bare (`Log__Share`), as it does its custom objects.
    const ns = namespaces.find((n) => o.name.toLowerCase().startsWith(`${n}__`));
    const bare = ns && o.name.slice(ns.length + 2).toLowerCase();
    if (bare && !source.has(bare)) installed.set(bare, o.name.toLowerCase());
  }
  // The project's own namespace: its objects are named bare, and its code may write `own__Name__c` too.
  if (ownNamespace) {
    for (const o of source.values()) {
      if (o.name.split('__').length !== 2) continue;
      installed.set(`${ownNamespace}__${o.name}`.toLowerCase(), o.name.toLowerCase());
      sourceNames.add(`${ownNamespace}__${o.name}`.toLowerCase());
    }
  }
  const targets = orgTargets([...source.values()]);
  const standardPrefixes = standard.index.objects.flatMap((o) => (o.keyPrefix ? [o.keyPrefix] : []));
  // A standard object the standard schema lacks gets none: its prefix is the platform's to say, so saving one is a Gap.
  const named = new Map(Object.entries(given).map(([n, p]) => [n.toLowerCase(), p]));
  // A custom object's `__Share` object has none: its describe reports a null key prefix (case dml/146).
  const prefixes = new Map([...keyPrefixes([...source.values()].filter((o) => o.name.includes('__') && !/__share$/i.test(o.name) && !inStandard(o.name) && !named.has(o.name.toLowerCase())), [...standardPrefixes, ...named.values()]), ...named]);
  const merged = new Map<string, SObjectSchema | undefined>();
  // The running user holds the System Administrator profile: its default record types are the user's (case dml/343).
  const profileDefaults = readProfileRecordTypeDefaults(sourceFolders);
  const assigned = readAssignedRecordTypes(sourceFolders, opts.permissionSets);
  const sobject = (name: string): SObjectSchema | undefined => {
    // The project's own object of a bare name is the one that name means, ahead of a package's of the same bare name.
    const key = source.has(name.toLowerCase()) ? name.toLowerCase() : (installed.get(name.toLowerCase()) ?? name.toLowerCase());
    if (!merged.has(key)) {
      const own = standard.object(key);
      // The variant's record types come with the standard schema's own (the Master record type).
      const typed = own && key in variantRecordTypes ? { ...own, recordTypes: [...(own.recordTypes ?? []), ...variantRecordTypes[key]!] } : own;
      const base = typed && middleNames ? withMiddleName(typed) : typed;
      const src = source.get(key);
      const layered = base && src ? layerOnStandard(base, src) : (base ?? src);
      const marked = layered && withProfileDefault(withOrgShape({ ...layered, ...(ownNamespace && { ownNamespace }) }, prefixes.get(key), targets), profileDefaults.get(key));
      const shaped = marked && withAssignment(marked, src?.recordTypes, assigned);
      merged.set(key, shaped && !base && missingStandardNames.has(key) ? { ...shaped, missingFromStandard: true } : shaped);
    }
    return merged.get(key);
  };
  // `Invalid type` is a name in none of: the platform's types, the SObjects, the source's classes. Without a platform list every name is possible.
  const platform = 'standard' in standard.index.from ? platformApexTypes(standard.index.from.apiVersion) : undefined;
  const types = new TypeNames([...standard.sobjectNames(), ...sourceNames], platform && { platform, classes: classNames }, platform !== undefined);
  // The same array each time: what is worked out from the names is kept by it.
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
      // A type without an object file has no key prefix of its own: the first custom metadata prefix (a run that reads its records stops at the missing describe anyway).
      return withCustomMetadataIds(key, sobject(type)?.keyPrefix ?? 'm00', customMetadata.get(key) ?? []);
    },
    orgDomain: () => DEFAULT_ORG_DOMAIN,
    cachePartitions: () => cachePartitions,
    orgSettings: () => settings,
  };
  // The org lists the record types of its objects as RecordType rows, which formulas and queries read (`RecordType.DeveloperName`).
  const typed = [...new Set([...source.values()].map((o) => o.name).concat(Object.keys(variantRecordTypes)))].map((n) => sobject(n)).filter((o): o is SObjectSchema => !!o?.recordTypes);
  return { schema, missingStandard, recordTypeRows: typed.flatMap((o) => recordTypeRows(o)) };
}

/** `o` as the org describes it: with its key prefix, the Master record type, the org's own objects among the targets of the lookups that take them, and the writable fields a feature opens. */
function withOrgShape(o: SObjectSchema, keyPrefix: string | undefined, targets: OrgTargets): SObjectSchema {
  const recordTypes = withMaster(o.name, withRecordTypeIds(o.name, o.recordTypes));
  const shaped: SObjectSchema = { ...o, ...(keyPrefix && { keyPrefix }), ...(recordTypes && { recordTypes }), childRelationships: withPlatformChildren(o, o.childRelationships), fields: withShareCascade(o.name, withFeatureWritable(o.name, withOrgTargets(o.name, o.fields, targets))) };
  // A custom object's children are the lookups of source plus the platform's (case describe/103), so its list is whole.
  if (/__c$/i.test(o.name) && !o.customSetting && !o.partial) delete shaped.partialChildren;
  return shaped;
}

