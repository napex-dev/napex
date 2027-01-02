// Everything an org holds during a run: one field a kind of state, and what the run needs of whatever runs it.

import type { ApexObject, ApexType, AsyncKind, FeatureParameter, SObjectDescribe, SeedRecord, UserSettings, Value } from '@napex/apex-model';
import type { HeldSize } from './platform-cache/capacity.ts';
import type { StoredFields } from '../store/stored-record.ts';
import type { Mark, RecordStore, Snapshot } from '../store/record-store.ts';
import type { TriggerContext } from './trigger-context.ts';

export type MetadataRow = Readonly<Record<string, string | number | boolean | null>>;

export interface OrgHost {
  sobject(name: string): SObjectDescribe | undefined;
  sobjectNames(): readonly string[];
  customMetadata(type: string): readonly MetadataRow[];
  triggerNames(object: string): string[];
  orgData(): readonly SeedRecord[];
  user(): UserSettings;
  idCounters(): Map<string, number> | undefined;
  runningLive(): boolean;
  isolatedTest(): boolean;
  copy(value: Value, cached?: boolean): Value;
  textOf(value: Value): string;
  sizeOf(list: Value): number;
  itemAt(list: Value, index: number): Value;
  listOf(type: string, records: readonly ApexObject[]): Value;
  mapOf(type: string, records: readonly (readonly [string, ApexObject])[]): Value;
  newObject(type: ApexType, held: unknown): Value;
  lastEventTriggerRun(): { saw?: LastRunSaw };
}

export interface LastRunSaw {
  retries: number;
  lastError: string | null;
  unordered: boolean;
}

export interface SubscriberRun {
  replayIds: readonly string[];
  resume: string | null;
  ended: boolean;
}

export interface HeldStore {
  readonly records: RecordStore;
  readonly started: Mark;
  readonly made?: RecordStore;
  adopt(snapshot: Snapshot): string[];
  copy(next: OrgRun): HeldStore;
}

interface ContextStart {
  mark?: Mark;
  read?: unknown;
}

export interface OrgState {
  jobs: JobState;
  store: HeldStore;
  savepoints: object[];
  heldHistory: HeldHistoryRow[];
  user: { readonly runAs: (string | null)[]; readonly contexts: ContextStart[] };
  mode: ModeState;
  formerOwners: Set<string>;
  atStart: { permissionSets?: readonly string[] };
  limits: LimitState;
  callouts: CalloutState;
  email: EmailState;
  events: EventState;
  saves: SaveState;
  cache: CacheState;
  featureValues: Map<FeatureParameter, Value>;
  search: { fixedIds: string[] };
  referencedObjects: Set<string>;
  loadedIds: Map<string, string>;
  entityCache: EntityCache;
  loadedMetadata: Map<string, readonly MetadataRow[]>;
  picklistEntries: { readonly saved: Set<string>; readonly tried: Set<string> };
}

export type OrgRun = Readonly<OrgState> & {
  readonly host: OrgHost;
  carry(next: OrgHost): OrgRun;
};

export interface JobState {
  queue: { readonly kind: AsyncKind; readonly seq: number }[];
  seq: number;
  running: AsyncKind | null;
  link: number;
  started: boolean;
  stopped: boolean;
  queueableJobs: number[];
  scheduledNames: string[];
  droppedNames: Set<string>;
  current: JobScope | null;
  signatures: Set<string>;
  aborted: Set<string>;
}

export interface JobScope {
  id: Value;
  depth: number;
  max: number | null;
  finalizer: Value;
  inFinalizer: boolean;
}

export interface ModeState {
  system: number;
  user: number;
  securityEnforced: number;
}

export interface Counts {
  dmlStatements: number;
  dmlRows: number;
  queries: number;
  queryRows: number;
  queryLocatorRows: number;
  soslQueries: number;
  asyncCalls: number;
  futureCalls: number;
  publishImmediate: number;
  cursors: number;
  cursorRows: number;
  cursorFetches: number;
  paginationCursors: number;
  paginationCursorRows: number;
  sync?: boolean;
}

interface LimitState {
  lastResult?: { result: Value; rows: number };
  contexts: Counts[];
  jobs: Counts[];
  readOnly?: true;
  uncounted?: true;
  machineReads?: number;
}

interface CalloutState {
  mock: Value | undefined;
  liveMock?: () => Value;
  webServiceMock: Value | undefined;
  counts: number[];
  limit: number;
  pendingDml: boolean;
  savepoint: boolean;
  refusal: Refusal | null;
}

export type Refusal = 'undeclared' | 'batch' | 'scheduled' | 'trigger';

interface EmailState {
  counts: number[];
  reserved: number;
}

export interface Subscriber {
  retries: number;
  lastError: string | null;
  held: ApexObject[];
  running?: SubscriberRun;
}

interface EventState {
  queue: ApexObject[];
  published: Map<string, number>;
  callbacks: (() => void)[];
  subscribers: Map<string, Subscriber>;
}

interface SaveState {
  depth: number;
  underWay: Saving[];
  triggers: TriggerContext[];
  firstDml: Map<object | null, { setup: boolean; object: string }>;
  insertedTaskStatus: Map<string, string>;
  heldRollups?: Map<string, Mark>;
}

interface EntityCache {
  versionData: Map<string, Value>;
  documents: Map<string, StoredFields>;
}

interface HeldHistoryRow {
  history: SObjectDescribe;
  fields: StoredFields;
}

export interface Saving {
  rows: readonly { savedAs?: string }[];
  resaved?: Set<string>;
}

interface CacheState {
  values: Map<string, Map<string, Value>>;
  expiries: Map<string, number>;
  sizes: Map<string, HeldSize>;
  revived: Map<Value, Value>;
}
