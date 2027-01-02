// Order of execution: the types of a save, its rows, its results and the attempt the phases work on (docs/explanation/design/saves.md).

import type { TriggerOp } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, type ApexObject, type AskedRules, type OrgSettings, type SObjectDescribe, type TriggerChain, type Value } from '@napex/apex-model';
import type { Mark, HeldStore, StoredRecord, StoredFields, FieldError } from '../../records/index.ts';

export interface DuplicateFound {
  rule: string;
  entityType: string;
  allowSave: boolean;
  message: string | null;
  matches: { rule: string; entityType: string; ids: string[]; standard?: true }[];
  listed?: true;
}

export type CreatedFields = Map<string, { name: string; value: Value }>;

export interface ChildChange {
  index: number;
  before?: StoredFields;
  after?: StoredFields;
}

export type Verb = 'insert' | 'update' | 'upsert' | 'delete' | 'undelete' | 'merge';

export type { TriggerOp };

export interface RowError extends FieldError {
  duplicate?: DuplicateFound;
  chain?: TriggerChain;
  added?: true;
}

export interface RowResult {
  id: string | null;
  errors: RowError[];
  created?: boolean;
  success?: boolean;
  errorsAbsent?: boolean;
}

export interface DmlRow extends RowError {
  index: number;
  id: string | null;
}

export interface SaveOptions {
  allowSave?: boolean;
  allowFieldTruncation?: boolean;
  asksRules?: AskedRules;
}

type Entry = 'statement' | 'eventBus' | 'testData';

interface SaveTerms {
  verb: Verb;
  allOrNone: boolean;
  options?: SaveOptions;
  entry?: Entry;
  ofFlow?: true;
}

export interface SaveCall extends SaveTerms {
  now: Value;
  writesOneTwice?: true;
  unfoundParents?: ReadonlyMap<number, RowError>;
}

export interface SaveRequest extends SaveTerms {
  rows: ApexObject[];
  matchOn?: { sobject: string; field: string };
  asSObjects?: true;
  single?: true;
  uncounted?: true;
  once?: true;
}

export interface AttemptRow {
  index: number;
  record: ApexObject;
  id: string | null;
  kind: TriggerOp;
  prior?: StoredRecord;
  filled?: CreatedFields;
  shown?: CreatedFields;
  incoming?: ApexObject;
  outgoing?: ApexObject;
  reserved?: string;
  savedAs?: string;
  published?: string;
  stored?: ApexObject;
}

export interface Attempt extends SaveCall {
  host: SaveHost;
  store: HeldStore;
  describe: SObjectDescribe;
  settings: OrgSettings;
  attemptStart: Mark;
  parentBaseline?: Mark;
  rows: AttemptRow[];
  resaved?: Set<string>;
  errors: Map<number, RowError[]>;
  refused: Set<number>;
  sameCall: Set<string>;
  checked?: AttemptRow[];
  abandoned?: true;
  saveParents: (changes: ChildChange[]) => Map<number, RowError[]>;
  priorFields?: ReadonlyMap<string, StoredRecord['fields']>;
  saveRefire: (records: ApexObject[], priors: Map<string, StoredRecord['fields']>) => RowResult[];
  saveCreated: (by: string, object: string, kind: 'insert' | 'update', records: readonly CreatedFields[]) => RowResult[];
}

export type Phase = (at: Attempt) => void;

export interface Step {
  name: string;
  run: Phase;
}

export function createdDescribe(at: Attempt, name: string, by: string): SObjectDescribe {
  const describe = at.host.sobject(name);
  if (!describe) throw new NotImplementedError(`${name}, created by a ${by}, is not in the schema`, at.host.loc, 'project-data');
  return describe;
}

export const liveRows = (at: Attempt): AttemptRow[] => at.rows.filter((r) => !at.errors.has(r.index));
