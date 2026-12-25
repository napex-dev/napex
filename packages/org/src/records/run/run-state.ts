// Everything an org holds during a run: one field a kind of state, and what the run needs of whatever runs it.

import type { ApexObject, ApexType, AsyncKind, FeatureParameter, SObjectDescribe, SeedRecord, UserSettings, Value } from '@napex/apex-model';
import type { StoredFields } from '../store/stored-record.ts';
import type { Mark, RecordStore, Snapshot } from '../store/record-store.ts';
import type { TriggerContext } from './trigger-context.ts';

export interface OrgHost {
  sobject(name: string): SObjectDescribe | undefined;
  sobjectNames(): readonly string[];
  customMetadata(type: string): readonly Readonly<Record<string, string | number | boolean | null>>[];
  triggerNames(object: string): string[];
  orgData(): readonly SeedRecord[];
  user(): UserSettings;
  idCounters(): Map<string, number> | undefined;
  runningLive(): boolean;
  copy(value: Value): Value;
  textOf(value: Value): string;
  sizeOf(list: Value): number;
  itemAt(list: Value, index: number): Value;
  listOf(type: string, records: readonly ApexObject[]): Value;
  mapOf(type: string, records: readonly (readonly [string, ApexObject])[]): Value;
  newObject(type: ApexType, held: unknown): Value;
}

export interface HeldStore {
  readonly records: RecordStore;
  readonly started: Mark;
  readonly made?: RecordStore;
  adopt(snapshot: Snapshot): string[];
  copy(next: OrgRun): HeldStore;
}

export interface OrgState {
  jobs: JobState;
  store: HeldStore;
  savepoints: object[];
  heldHistory: HeldHistoryRow[];
  user: { readonly runAs: (string | null)[] };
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
}

export type OrgRun = Readonly<OrgState> & {
  readonly host: OrgHost;
  carry(next: OrgHost): OrgRun;
};

export interface JobState {
  queue: { readonly kind: AsyncKind; readonly seq: number }[];
  seq: number;
  running: AsyncKind | null;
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
}

interface CalloutState {
  mock: Value | undefined;
  liveMock?: () => Value;
  webServiceMock: Value | undefined;
  counts: number[];
  pendingDml: boolean;
  savepoint: boolean;
  refusal: Refusal | null;
}

export type Refusal = 'undeclared' | 'batch' | 'scheduled';

interface EmailState {
  counts: number[];
  reserved: number;
}

interface EventState {
  queue: ApexObject[];
  published: number;
}

interface SaveState {
  depth: number;
  underWay: Saving[];
  triggers: TriggerContext[];
  firstDml: Map<object | null, { setup: boolean; object: string }>;
  insertedTaskStatus: Map<string, string>;
  heldRollups?: Map<string, Mark>;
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
  revived: Map<Value, Value>;
}
