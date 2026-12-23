// How source layers: source folders on one another, source on the standard schema, and source's rules on an org's describe (docs/explanation/design/project.md).
// Every attribute of the object schema has a rule in LAYER_RULES; an attribute without one fails typecheck.

import type { CachePartition, CustomMetadataRecord, FieldDescribe } from '@napex/plugin-api';
import type { Mirror, SObjectSchema } from './format.ts';
import { layerTranslations } from './translations.ts';

/** The components metadata can switch off (`active`, `isActive`, `ruleStatus`). A flow is switched off by its status. */
export type Switchable = 'validationRules' | 'duplicateRules' | 'matchingRules' | 'workflowRules';

/** Tells the reader's caller of a component a folder holds switched off. */
export type SwitchedOff = (object: string, kind: Switchable, name: string) => void;

/** What one source folder says: its mirror, and what layering it on an earlier folder needs besides. */
export interface SourceRead extends Mirror {
  /** The namespace of the library the folder holds; the project's own folders have none. */
  namespace?: string;
  /** By object name, the components the folder holds switched off. They replace an earlier folder's of the same name. */
  switchedOff: ReadonlyMap<string, Partial<Record<Switchable, readonly string[]>>>;
  /** Every flow in the folder, whatever its status, type or object: a flow's name is the org's, not an object's. */
  flowNames: readonly string[];
  /** The objects whose own file (`.object`, `.object-meta.xml`) the folder holds. */
  objectFiles: ReadonlySet<string>;
}

interface Context {
  below: SObjectSchema;
  above: SObjectSchema;
  /** Whether that side has read the object's own file. */
  belowFiled: boolean;
  aboveFiled: boolean;
  /** The namespaces of the libraries among the folders, in lowercase. */
  libraries?: ReadonlySet<string>;
}

/** The value of an attribute when `above` lies on `below`; undefined leaves the attribute out. */
type Rule<T> = (below: T, above: T, at: Context) => T;

export interface LayerRule<T> {
  /** A later source folder on an earlier one. */
  folder: Rule<T>;
  /** Source on the standard schema. */
  standard: Rule<T>;
  /** Source on the describe of an org, which already has all of the object but the rules of source (docs/explanation/design/project.md). */
  describe: Rule<T>;
}

export type LayerRules<T> = { [K in keyof T]-?: LayerRule<T[K]> };

const below = <T>(a: T): T => a;
const laterSet = <T>(a: T, b: T): T => b ?? a;
const eitherTrue = <T extends true | undefined>(a: T, b: T): T => a ?? b;
const bothTrue = <T extends true | undefined>(a: T, b: T): T => (a && b) as T;

/** A flag of the object's own file: a later folder that holds the file sets it, false included; one without leaves it, and only adds what a field says (`trackHistory`). */
const filedFlag = <T extends true | undefined>(a: T, b: T, at: Context): T => (at.belowFiled && at.aboveFiled ? b : (a ?? b));

/** `a` without the items `b` replaces (the same key), then `b`, in `order` when given. */
function merged<T>(a: readonly T[] | undefined, b: readonly T[] | undefined, key: (item: T) => string, order?: (x: T, y: T) => number): T[] {
  const replaced = new Set((b ?? []).map(key));
  const out = [...(a ?? []).filter((item) => !replaced.has(key(item))), ...(b ?? [])];
  return order ? out.sort(order) : out;
}

const orNone = <T>(list: T[]): T[] | undefined => (list.length ? list : undefined);

const text = (x: string, y: string): number => (x < y ? -1 : x > y ? 1 : 0);

/** A rule's name without a namespace: a package's own source names its rule bare, the org with the prefix. */
const bareName = <T extends { name: string }>(item: T): string => item.name.split('__').pop()!.toLowerCase();
const fullName = <T extends { name: string }>(item: T): string => item.name.toLowerCase();
/** The order the org lists rules in. */
const listed = <T extends { name: string }>(x: T, y: T): number => text(x.name.toLowerCase(), y.name.toLowerCase());

/** `b`'s components added to `a`'s, one of `b` replacing the one of its name; listed by name. */
export const byNameLaterWins = <T extends { name: string }>(a: readonly T[] | undefined, b: readonly T[] | undefined): T[] => merged(a, b, bareName, listed);

/** A rule's identity between source folders: a library's namespace is part of it, so a library never replaces the project's rule of a bare name. */
function identity<T extends { name: string }>(item: T, libraries: ReadonlySet<string> | undefined): string {
  const name = fullName(item);
  const at = name.indexOf('__');
  return at > 0 && libraries?.has(name.slice(0, at)) ? name : bareName(item);
}

/** A list of components: they add up, the later one of a key winning. */
function components<T>(key: (item: T, libraries?: ReadonlySet<string>) => string, order?: (x: T, y: T) => number): LayerRule<readonly T[] | undefined> {
  const rule: Rule<readonly T[] | undefined> = (a, b, at) => orNone(merged(a, b, (item) => key(item, at.libraries), order));
  return { folder: rule, standard: rule, describe: rule };
}

/** An attribute an org's describe has of its own: source changes it only where the schema is built from source. */
const shape = <T>(folder: Rule<T>, standard: Rule<T> = below): LayerRule<T> => ({ folder, standard, describe: below });

/** The synthesized fields that follow a fact which adds up (activities, record types) rather than the object's own file. */
const FOLLOWING_FIELDS = new Set(['LastActivityDate', 'RecordTypeId']);

/**
 * A field of a later folder replaces the field of its name. The fields source does not state (Id, Name, OwnerId...) are made
 * from the object's own file, so a folder without it (one that only adds fields to an object) does not bring them.
 */
function folderFields<F extends FieldDescribe>(a: readonly F[], b: readonly F[], at: Context): F[] {
  const stated = (f: F) => f.fromSource || FOLLOWING_FIELDS.has(f.name);
  // A later object file that switches activities off takes their field along.
  const off = at.belowFiled && at.aboveFiled && !at.above.activities;
  const earlier = at.aboveFiled ? a.filter((f) => stated(f) && !(off && f.name === 'LastActivityDate')) : a;
  const later = !at.aboveFiled && at.belowFiled ? b.filter(stated) : b;
  // By code point, as the org lists them (`ReqPick__c` before `Req__c`).
  return merged(earlier, later, fullName, (x, y) => text(x.name, y.name));
}

/**
 * A field of source replaces the standard schema's of its name. A retrieved standard lookup (`OwnerId.field-meta.xml`) names no
 * target, so it keeps the standard schema's target and relationship.
 */
function standardFields<F extends FieldDescribe>(a: readonly F[], b: readonly F[], at: Context): F[] {
  // A standard object that source only lists carries a placeholder Id: the standard schema's (its label) wins.
  const placeholder = at.above.partial && a.some((f) => f.name === 'Id');
  const standard = new Map(a.map((f) => [fullName(f), f]));
  const customized = (f: F): F => {
    const own = standard.get(fullName(f));
    return own?.referenceTo && !f.referenceTo ? { ...f, referenceTo: own.referenceTo, relationshipName: own.relationshipName } : f;
  };
  return merged(a, (placeholder ? b.filter((f) => f.name !== 'Id') : b).map(customized), fullName);
}

type ChildRelationships = SObjectSchema['childRelationships'];
const childKey = (r: NonNullable<ChildRelationships>[number]): string => (r.relationshipName ?? `${r.childSObject}.${r.field}`).toLowerCase();

export const LAYER_RULES: LayerRules<SObjectSchema> = {
  name: shape(below),
  ownNamespace: shape(laterSet),
  keyPrefix: shape(laterSet),
  // A folder without the object's file labels it with its API name.
  label: shape((a, b, at) => (b === at.above.name ? a : b)),
  labelPlural: shape(laterSet),
  translations: shape(layerTranslations, layerTranslations),
  publishImmediately: shape(filedFlag),
  feedEnabled: shape(filedFlag),
  custom: shape(eitherTrue),
  queryable: shape(eitherTrue),
  createable: shape(eitherTrue),
  updateable: shape(eitherTrue),
  deletable: shape(eitherTrue),
  searchable: shape(filedFlag),
  // What the object's own file says may lie in another folder than its fields. The standard schema states none of these.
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
    (a, b) => orNone(merged(a, b, (r) => r.toLowerCase())),
    (a, b) => orNone(merged(a, b, (r) => r.toLowerCase())),
  ),
  recordTypes: shape(
    (a, b) => orNone(merged(a, b, (r) => r.developerName.toLowerCase(), (x, y) => x.developerName.localeCompare(y.developerName))),
    // The standard schema has no record type of its own but Master, and those a variant brings: they stay in front.
    (a, b) => orNone(merged(a, b, (r) => r.developerName.toLowerCase())),
  ),
  fields: shape(folderFields, standardFields),
  childRelationships: shape(
    (a, b) => orNone(merged(a, b, childKey, (x, y) => `${x.childSObject}.${x.field}`.localeCompare(`${y.childSObject}.${y.field}`))),
    (a, b) => merged(a, b, childKey),
  ),
  partial: shape(bothTrue, bothTrue),
  partialChildren: shape(bothTrue),
  missingFromStandard: shape(bothTrue),
  validationRules: components(identity, listed),
  duplicateRules: components(identity, listed),
  matchingRules: components(identity, listed),
  // A library's set stands beside the project's of its name; describe lookup picks between them.
  fieldSets: components((set) => `${set.namespace ?? ''}.${bareName(set)}`.toLowerCase(), listed),
  workflowRules: components(identity),
  workflowFieldUpdates: components(identity),
  workflowTasks: components(identity),
  // A lead field is copied to one field of each record a conversion makes.
  leadConvertMappings: components((m) => `${m.output}.${m.from}`.toLowerCase()),
  recordFlows: components(fullName, listed),
  emailAlerts: components(identity, listed),
  // Criteria-based and owner-based rules are two metadata types, each with its own names.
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

/** The object of source on the standard schema's object of its name. */
export function layerOnStandard(standard: SObjectSchema, source: SObjectSchema): SObjectSchema {
  return combine('standard', { below: standard, above: source, belowFiled: true, aboveFiled: false });
}

/** An org's describe of an object with the rules of source on it. */
export function rulesOnDescribe(described: SObjectSchema, source: SObjectSchema): SObjectSchema {
  return combine('describe', { below: described, above: source, belowFiled: true, aboveFiled: false });
}

/** What one source folder says, with the Platform Cache partitions it defines. */
export type FolderContents = SourceRead & { cachePartitions?: readonly CachePartition[] };

export interface LayeredSource {
  /** By lowercase name. */
  objects: Map<string, SObjectSchema>;
  /** By lowercase type name. */
  customMetadata: Map<string, CustomMetadataRecord[]>;
  cachePartitions: CachePartition[];
}

/** `object` without the components `keep` refuses, of one list. */
function without<K extends Switchable | 'recordFlows'>(object: SObjectSchema, kind: K, keep: (item: { name: string }) => boolean): SObjectSchema {
  const list: readonly { name: string }[] | undefined = object[kind];
  if (!list || list.every(keep)) return object;
  const out: SObjectSchema = { ...object, [kind]: list.filter(keep) };
  if (!out[kind]?.length) delete out[kind];
  return out;
}

/** Takes from the earlier folders' objects what a later folder holds switched off, or holds as a flow. */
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
  // A later version of a flow may no longer be record-triggered, or start on another object.
  const flows = new Set(folder.flowNames.map((n) => n.toLowerCase()));
  for (const [key, object] of objects) objects.set(key, without(object, 'recordFlows', (flow) => !flows.has(fullName(flow))));
  // A later version of a lookup may name its child relationship otherwise, or point at another parent: the earlier one's is gone.
  const restated = new Set(folder.objects.flatMap((o) => o.fields.filter((f) => f.fromSource).map((f) => `${o.name}.${f.name}`.toLowerCase())));
  for (const [key, object] of objects) {
    const kept = object.childRelationships?.filter((r) => !restated.has(`${r.childSObject}.${r.field}`.toLowerCase()));
    if (!kept || kept.length === object.childRelationships!.length) continue;
    const { childRelationships: _earlier, ...rest } = object;
    objects.set(key, kept.length ? { ...rest, childRelationships: kept } : rest);
  }
}

/** The source folders as deploying them in this order to one org leaves it: different components add up, and of one component the later folder's version is the org's, active or not. */
export function layerFolders(folders: readonly FolderContents[]): LayeredSource {
  const objects = new Map<string, SObjectSchema>();
  const customMetadata = new Map<string, CustomMetadataRecord[]>();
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
    for (const [type, records] of folder.customMetadata) {
      const key = type.toLowerCase();
      customMetadata.set(key, merged(customMetadata.get(key), records, (r) => `${r.NamespacePrefix ?? ''}.${r.DeveloperName}`.toLowerCase(), (x, y) => String(x.DeveloperName).localeCompare(String(y.DeveloperName))));
    }
    cachePartitions = merged(cachePartitions, folder.cachePartitions, (p) => `${p.namespace}.${p.name}`.toLowerCase());
  }
  return { objects, customMetadata, cachePartitions };
}
