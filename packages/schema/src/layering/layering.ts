// How source layers: source folders on one another, source on the standard schema, and source's rules on an org's describe.
import { NotImplementedError, type CachePartition, type CustomMetadataRecord, type FieldDescribe } from '@napex/apex-model';
import type { ReadSchema, SObjectSchema } from '../format.ts';
import { layerTranslations } from '../source/translations.ts';

export type Switchable = 'validationRules' | 'duplicateRules' | 'matchingRules' | 'workflowRules' | 'assignmentRules' | 'autoResponseRules' | 'escalationRules' | 'entitlementProcesses';

const FLOW_KINDS = ['recordFlows', 'processes', 'eventProcesses', 'eventFlows'] as const;

export type SwitchedOff = (object: string, kind: Switchable, name: string) => void;

export interface SourceRead extends ReadSchema {
  namespace?: string;
  switchedOff: ReadonlyMap<string, Partial<Record<Switchable, readonly string[]>>>;
  flowNames: readonly string[];
  objectFiles: ReadonlySet<string>;
  unlabelledRecords?: ReadonlySet<CustomMetadataRecord>;
}

interface Context {
  below: SObjectSchema;
  above: SObjectSchema;
  belowFiled: boolean;
  aboveFiled: boolean;
  libraries?: ReadonlySet<string>;
}

type Rule<T> = (below: T, above: T, at: Context) => T;

interface LayerRule<T> {
  folder: Rule<T>;
  standard: Rule<T>;
  describe: Rule<T>;
}

export type LayerRules<T> = { [K in keyof T]-?: LayerRule<T[K]> };

const below = <T>(a: T): T => a;
const laterSet = <T>(a: T, b: T): T => b ?? a;
const eitherTrue = <T extends true | undefined>(a: T, b: T): T => a ?? b;
const bothTrue = <T extends true | undefined>(a: T, b: T): T => (a && b) as T;

const filedFlag = <T extends boolean | undefined>(a: T, b: T, at: Context): T => (at.belowFiled && at.aboveFiled ? b : (a ?? b));

function merged<T>(a: readonly T[] | undefined, b: readonly T[] | undefined, key: (item: T) => string, order?: (x: T, y: T) => number): T[] {
  const replaced = new Set((b ?? []).map(key));
  const out = [...(a ?? []).filter((item) => !replaced.has(key(item))), ...(b ?? [])];
  return order ? out.sort(order) : out;
}

const orNone = <T>(list: T[]): T[] | undefined => (list.length ? list : undefined);

const text = (x: string, y: string): number => (x < y ? -1 : x > y ? 1 : 0);

const bareName = <T extends { name: string }>(item: T): string => item.name.split('__').pop()!.toLowerCase();
const fullName = <T extends { name: string }>(item: T): string => item.name.toLowerCase();
const listed = <T extends { name: string }>(x: T, y: T): number => text(x.name.toLowerCase(), y.name.toLowerCase());

export const byNameLaterWins = <T extends { name: string }>(a: readonly T[] | undefined, b: readonly T[] | undefined): T[] => merged(a, b, bareName, listed);

function identity<T extends { name: string }>(item: T, libraries: ReadonlySet<string> | undefined): string {
  const name = fullName(item);
  const at = name.indexOf('__');
  return at > 0 && libraries?.has(name.slice(0, at)) ? name : bareName(item);
}

function components<T>(key: (item: T, libraries?: ReadonlySet<string>) => string, order?: (x: T, y: T) => number): LayerRule<readonly T[] | undefined> {
  const rule: Rule<readonly T[] | undefined> = (a, b, at) => orNone(merged(a, b, (item) => key(item, at.libraries), order));
  return { folder: rule, standard: rule, describe: rule };
}

const shape = <T>(folder: Rule<T>, standard: Rule<T> = below): LayerRule<T> => ({ folder, standard, describe: below });

const FOLLOWING_FIELDS = new Set(['LastActivityDate', 'RecordTypeId']);

function folderFields<F extends FieldDescribe>(a: readonly F[], b: readonly F[], at: Context): F[] {
  const stated = (f: F) => f.fromSource || FOLLOWING_FIELDS.has(f.name);
  const off = at.belowFiled && at.aboveFiled && !at.above.activities;
  const earlier = at.aboveFiled ? a.filter((f) => stated(f) && !(off && f.name === 'LastActivityDate')) : a;
  const later = !at.aboveFiled && at.belowFiled ? b.filter(stated) : b;
  return merged(earlier, later, fullName, (x, y) => text(x.name, y.name));
}

const NEVER_IN_SOURCE = ['compoundFieldName', 'compoundFieldUnrecorded', 'namePointing', 'namePointingUnrecorded'] as const;

function standardFields<F extends FieldDescribe>(a: readonly F[], b: readonly F[], at: Context): F[] {
  const placeholder = at.above.partial && a.some((f) => f.name === 'Id');
  const standard = new Map(a.map((f) => [fullName(f), f]));
  const customized = (f: F): F => {
    const own = standard.get(fullName(f));
    if (!own) return f;
    const { namePointingUnrecorded: _, ...stated } = f;
    const described = { ...stated, ...(Object.fromEntries(NEVER_IN_SOURCE.filter((k) => own[k] !== undefined).map((k) => [k, own[k]])) as Partial<F>) } as F;
    return own.referenceTo && !f.referenceTo ? { ...described, referenceTo: own.referenceTo, relationshipName: own.relationshipName } : described;
  };
  return merged(a, (placeholder ? b.filter((f) => f.name !== 'Id') : b).map(customized), fullName);
}

type ChildRelationships = SObjectSchema['childRelationships'];
const childKey = (r: NonNullable<ChildRelationships>[number]): string => (r.relationshipName ?? `${r.childSObject}.${r.field}`).toLowerCase();

export const LAYER_RULES: LayerRules<SObjectSchema> = {
  name: shape(below),
  ownNamespace: shape(laterSet),
  keyPrefix: shape(laterSet),
  label: shape((a, b, at) => (b === at.above.name ? a : b)),
  labelPlural: shape(laterSet),
  translations: shape(layerTranslations, layerTranslations),
  publishImmediately: shape(filedFlag),
  feedEnabled: shape(filedFlag, laterSet),
  custom: shape(eitherTrue),
  queryable: shape(eitherTrue),
  createable: shape(eitherTrue),
  updateable: shape(eitherTrue),
  deletable: shape(eitherTrue),
  searchable: shape(filedFlag),
  unrecordedSettings: shape(filedFlag),
  customSetting: shape(filedFlag, eitherTrue),
  activities: shape(filedFlag, eitherTrue),
  history: shape(filedFlag, eitherTrue),
  trackedFields: shape(
    (a, b) => orNone(merged(a, b, (f) => f.toLowerCase())),
    (a, b) => orNone(merged(a, b, (f) => f.toLowerCase())),
  ),
  sharingModel: shape(laterSet, laterSet),
  externalSharingModel: shape(laterSet, laterSet),
  sharingReasons: shape(
    (a, b) => orNone(merged(a, b, (r) => r.value.toLowerCase())),
    (a, b) => orNone(merged(a, b, (r) => r.value.toLowerCase())),
  ),
  recordTypes: shape(
    (a, b) => orNone(merged(a, b, (r) => r.developerName.toLowerCase(), (x, y) => x.developerName.localeCompare(y.developerName))),
    (a, b) => orNone(merged(a, b, (r) => r.developerName.toLowerCase())),
  ),
  recordTypeAccess: { folder: laterSet, standard: laterSet, describe: laterSet },
  fields: shape(folderFields, standardFields),
  childRelationships: shape(
    (a, b) => orNone(merged(a, b, childKey, (x, y) => `${x.childSObject}.${x.field}`.localeCompare(`${y.childSObject}.${y.field}`))),
    (a, b) => merged(a, b, childKey),
  ),
  partial: shape(bothTrue, bothTrue),
  tabbed: shape(eitherTrue, eitherTrue),
  describeFacts: shape(below),
  refusedDml: shape(below),
  partialChildren: shape(bothTrue),
  missingFromStandard: shape(bothTrue),
  describedOnly: shape(bothTrue),
  validationRules: components(identity, listed),
  duplicateRules: components(identity, listed),
  matchingRules: components(identity, listed),
  fieldSets: components((set) => `${set.namespace ?? ''}.${bareName(set)}`.toLowerCase(), listed),
  workflowRules: components(identity),
  workflowFieldUpdates: components(identity),
  workflowTasks: components(identity),
  leadConvertMappings: components((m) => `${m.output}.${m.from}`.toLowerCase()),
  recordFlows: components(fullName, listed),
  processes: components(fullName, listed),
  eventProcesses: components(fullName, listed),
  eventFlows: components(fullName, listed),
  assignmentRules: components(identity),
  autoResponseRules: components(identity),
  escalationRules: components(identity),
  entitlementProcesses: components(identity, listed),
  emailAlerts: components(identity, listed),
  sharingRules: components((r, libraries) => `${r.type}.${identity(r, libraries)}`),
};

function combine(column: keyof LayerRule<unknown>, at: Context): SObjectSchema {
  const out: Record<string, unknown> = { ...at.below };
  for (const [attribute, rules] of Object.entries(LAYER_RULES) as [keyof SObjectSchema, LayerRule<unknown>][]) {
    const value = rules[column](at.below[attribute], at.above[attribute], at);
    if (value === undefined) delete out[attribute];
    else out[attribute] = value;
  }
  return out as unknown as SObjectSchema;
}

export function layerOnStandard(standard: SObjectSchema, source: SObjectSchema): SObjectSchema {
  return combine('standard', { below: standard, above: source, belowFiled: true, aboveFiled: false });
}

export function rulesOnDescribe(described: SObjectSchema, source: SObjectSchema): SObjectSchema {
  return combine('describe', { below: described, above: source, belowFiled: true, aboveFiled: false });
}

export type FolderContents = SourceRead & { cachePartitions?: readonly CachePartition[] };

export interface LayeredSource {
  objects: Map<string, SObjectSchema>;
  customMetadata: Map<string, CustomMetadataRecord[]>;
  cachePartitions: CachePartition[];
}

function without<K extends Switchable | (typeof FLOW_KINDS)[number]>(object: SObjectSchema, kind: K, keep: (item: { name: string }) => boolean): SObjectSchema {
  const list: readonly { name: string }[] | undefined = object[kind];
  if (!list || list.every(keep)) return object;
  const out: SObjectSchema = { ...object, [kind]: list.filter(keep) };
  if (!out[kind]?.length) delete out[kind];
  return out;
}

function withdraw(objects: Map<string, SObjectSchema>, folder: SourceRead, libraries: ReadonlySet<string>): void {
  for (const [name, kinds] of folder.switchedOff) {
    let object = objects.get(name.toLowerCase());
    if (!object) continue;
    for (const [kind, names] of Object.entries(kinds) as [Switchable, readonly string[]][]) {
      const off = new Set(names.map((n) => identity({ name: n }, libraries)));
      object = without(object, kind, (rule) => !off.has(identity(rule, libraries)));
    }
    objects.set(name.toLowerCase(), object);
  }
  const flows = new Set(folder.flowNames.map((n) => n.toLowerCase()));
  for (const [key, object] of objects) objects.set(key, FLOW_KINDS.reduce((kept, kind) => without(kept, kind, (flow) => !flows.has(fullName(flow))), object));
  const restated = new Set(folder.objects.flatMap((o) => o.fields.filter((f) => f.fromSource).map((f) => `${o.name}.${f.name}`.toLowerCase())));
  for (const [key, object] of objects) {
    const kept = object.childRelationships?.filter((r) => !restated.has(`${r.childSObject}.${r.field}`.toLowerCase()));
    if (!kept || kept.length === object.childRelationships!.length) continue;
    const { childRelationships: _earlier, ...rest } = object;
    objects.set(key, kept.length ? { ...rest, childRelationships: kept } : rest);
  }
}

const recordKey = (r: CustomMetadataRecord): string => `${r.NamespacePrefix ?? ''}.${r.DeveloperName}`.toLowerCase();

function overridden(packaged: CustomMetadataRecord, own: CustomMetadataRecord): CustomMetadataRecord {
  const stated = new Set(Object.keys(own).map((field) => field.toLowerCase()));
  const kept = Object.entries(packaged).filter(([field]) => !stated.has(field.toLowerCase()));
  return { ...Object.fromEntries(kept), ...own };
}

function layerRecords(folders: readonly FolderContents[]): Map<string, CustomMetadataRecord[]> {
  const packaged = new Map<string, CustomMetadataRecord[]>();
  const own = new Map<string, CustomMetadataRecord[]>();
  for (const folder of folders) {
    const into = folder.namespace ? packaged : own;
    for (const [type, records] of folder.customMetadata) into.set(type.toLowerCase(), merged(into.get(type.toLowerCase()), records, recordKey));
  }
  const out = new Map(packaged);
  for (const [type, records] of own) {
    const below = new Map((packaged.get(type) ?? []).map((r) => [recordKey(r), r]));
    const above = records.map((r) => {
      const under = below.get(recordKey(r));
      if (!under) return r;
      if (folders.some((f) => f.unlabelledRecords?.has(r))) throw new NotImplementedError(`a custom metadata record without a label over a package's record (${String(r.QualifiedApiName)} of ${type})`);
      return overridden(under, r);
    });
    out.set(type, merged(packaged.get(type), above, recordKey));
  }
  for (const records of out.values()) records.sort((x, y) => String(x.DeveloperName).localeCompare(String(y.DeveloperName)));
  return out;
}

export function layerFolders(folders: readonly FolderContents[]): LayeredSource {
  const objects = new Map<string, SObjectSchema>();
  let cachePartitions: CachePartition[] = [];
  const filed = new Set<string>();
  const libraries = new Set(folders.flatMap((f) => (f.namespace ? [f.namespace.toLowerCase()] : [])));
  for (const folder of folders) {
    withdraw(objects, folder, libraries);
    const files = new Set([...folder.objectFiles].map((n) => n.toLowerCase()));
    for (const above of folder.objects) {
      const key = above.name.toLowerCase();
      const seen = objects.get(key);
      objects.set(key, seen ? combine('folder', { below: seen, above, belowFiled: filed.has(key), aboveFiled: files.has(key), libraries }) : above);
    }
    for (const key of files) filed.add(key);
    cachePartitions = merged(cachePartitions, folder.cachePartitions, (p) => `${p.namespace}.${p.name}`.toLowerCase());
  }
  return { objects, customMetadata: layerRecords(folders), cachePartitions };
}
