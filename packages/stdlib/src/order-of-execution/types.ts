// Order of execution: the types of a save, its rows, its results and the attempt the phases work on (docs/explanation/design/saves.md).

import { NotImplementedError, type ApexObject, type NativeContext, type OrgSettings, type SObjectDescribe, type TriggerChain, type Value } from '@napex/plugin-api';
import type { DuplicateFound } from '../duplicate-rules.ts';
import type { ChildChange } from '../parent-save.ts';
import type { Mark, OrgStore, StoredRecord } from '../org-store.ts';
import type { CreatedFields } from './created.ts';

/** The Apex verb a caller passes: the only kind of save a caller names. */
export type Verb = 'insert' | 'update' | 'upsert' | 'delete' | 'undelete' | 'merge';

/** What one row's save is, worked out inside the module: an upsert row is an insert or an update. */
export type RowKind = 'insert' | 'update' | 'delete' | 'undelete';

/** Why the org refused a row: a Database.Error. */
export interface RowError {
  code: string;
  message: string;
  fields: string[];
  /** What a duplicate rule found: the error is then a Database.DuplicateError (case dml/145). */
  duplicate?: DuplicateFound;
  /** Set on the refusals of a chain of nested triggers that the trigger depth ended (case triggers/023): see `TriggerChain`. The DmlException carries it. */
  chain?: TriggerChain;
}

/** The result of one row, as plain data: the plugin that called the save builds its result class from it. */
export interface RowResult {
  id: string | null;
  errors: RowError[];
  /** upsert: whether the row was inserted. */
  created?: boolean;
  /** Whether the row succeeded when that is not "no errors": a published event's result carries OPERATION_ENQUEUED. */
  success?: boolean;
  /** A result read from JSON that had no `errors`: getErrors() is then null (case dml/243). */
  errorsAbsent?: boolean;
}

/** A DmlException's failed row (getDmlIndex, getDmlType, ...). */
export interface DmlRow extends RowError {
  index: number;
  id: string | null;
}

/** What a call passes besides its rows: the DMLOptions a save check reads (case dml/149). Options of one call never reach the next. */
export interface SaveOptions {
  /** DuplicateRuleHeader.allowSave. */
  allowSave?: boolean;
  /** DmlOptions.allowFieldTruncation: a text longer than its field is cut instead of refused (case dml/267). */
  allowFieldTruncation?: boolean;
}

/** How a save was asked for when that changes what the org does with an `__e` object: a DML statement, or EventBus.publish. */
export type Entry = 'statement' | 'eventBus';

/** What a call says about how it saves, whatever its rows: shared by the request a caller gives and the attempt the phases work on. */
export interface SaveTerms {
  verb: Verb;
  allOrNone: boolean;
  /** The DMLOptions of the call. A save a trigger makes is a call of its own and has none. */
  options?: SaveOptions;
  /** How the call was asked for, when the object's phases care (an event may be published again through EventBus.publish only). */
  entry?: Entry;
}

/** The terms of a call and the one clock it runs on, so every row gets the same timestamp. */
export interface SaveCall extends SaveTerms {
  now: Value;
}

/** What a caller gives `save`. */
export interface SaveRequest extends SaveTerms {
  rows: ApexObject[];
  /** upsert: the field the rows are matched to stored rows by (Database.upsert's second argument); without it an upsert goes by each row's Id. */
  matchOn?: { sobject: string; field: string };
}

/** One row of a save attempt, with the kind of its save and what the phases found out about it. */
export interface AttemptRow {
  /** The row's position in the caller's list. */
  index: number;
  record: ApexObject;
  /** The Id the row saves to: the record's own, or the one an upsert's match field found for it. */
  id: string | null;
  kind: RowKind;
  /** The stored record before this save: none for an insert. */
  prior?: StoredRecord;
  /** The fields a plan phase filled before the before triggers (by lowercase name): the trigger copy gets them, the caller's record does not. */
  filled?: Map<string, { name: string; value: Value }>;
  /** The trigger copy has its record type and field defaults (default-fields.ts): they are filled once. */
  defaulted?: true;
  /** The trigger record of what is saved: none for a delete. Triggers see copies (case triggers/003). */
  incoming?: ApexObject;
  /** The trigger record of what was stored before: none for an insert. */
  outgoing?: ApexObject;
  /** The Id a new row is stored under when a unique check had to name it before the write (duplicate-rules phase). */
  reserved?: string;
  /** Set by the write: the row is stored in this attempt, under this Id. */
  savedAs?: string;
  /** Set by the write for an `__e` row: the event is queued on the event bus, under this Id, and nothing is stored. */
  published?: string;
  /** The stored record as after triggers see it, read-only. */
  stored?: ApexObject;
}

/** The save attempt the phases work on: a try at saving rows of one object and one kind, which the module may undo and repeat. */
export interface Attempt extends SaveCall {
  ctx: NativeContext;
  store: OrgStore;
  describe: SObjectDescribe;
  /** The org's settings: a phase that reads one the mirror did not read stops with a Gap naming it. */
  settings: OrgSettings;
  /** The store before this attempt: a rollback goes here. */
  attemptStart: Mark;
  /** Set for a parent save: the store before the child's DML. */
  parentBaseline?: Mark;
  /** The rows of this attempt, in the caller's order. */
  rows: AttemptRow[];
  /** The errors so far, by row index: a row that has one goes no further. */
  errors: Map<number, RowError[]>;
  /** The rows the platform refused before anything ran: their errors do not undo the attempt. */
  refused: Set<number>;
  /** The Ids of the rows this attempt has stored so far. */
  sameCall: Set<string>;
  /** The rows that entered the save checks, in order: set by the custom validation phase for the duplicate rule phase. */
  checked?: AttemptRow[];
  /** Set when the rest of the plan must not run: all or none, and a row refused. */
  stop: boolean;
  /** Set when the attempt is given up here: nothing after this phase runs, and it is tried again without the failed rows (a restricted delete, case dml/475). */
  abandoned?: true;
  /** Saves the parents a child's change touches (the parent save phase recurses through this). */
  saveParents: (changes: ChildChange[]) => Map<number, RowError[]>;
  /** The fields a record had before the save a workflow field update runs in, by Id: what Trigger.old shows in every re-fire of the update triggers (workflow/refire.ts). */
  priorFields?: ReadonlyMap<string, StoredRecord['fields']>;
  /** Saves workflow field updates: the update triggers run once more on them (workflow/refire.ts). One result per record. */
  saveRefire: (records: ApexObject[], priors: Map<string, StoredRecord['fields']>) => RowResult[];
  /** Saves records this attempt's plan creates, each by the plan of its own the platform layer names (created.ts): one result per record. */
  saveCreated: (by: string, object: string, kind: 'insert' | 'update', records: readonly CreatedFields[]) => RowResult[];
}

/** A phase: a plain function of the attempt. It runs what the saved object has at that point and skips rows that have nothing for it. */
export type Phase = (at: Attempt) => void;

/** The rows of an attempt that have no error yet. */
/** The describe of an object a plan creates (`by` names what creates it): one the schema lacks is a Gap. */
export function createdDescribe(at: Attempt, name: string, by: string): SObjectDescribe {
  const describe = at.ctx.sobject(name);
  if (!describe) throw new NotImplementedError(`${name}, created by a ${by}, is not in the schema`, at.ctx.loc);
  return describe;
}

export const liveRows = (at: Attempt): AttemptRow[] => at.rows.filter((r) => !at.errors.has(r.index));
