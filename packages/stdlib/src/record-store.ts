// The org store's interface: a frozen seed layer shared by every run, a run layer of what the run changed, merged on read (docs/explanation/design/data.md).

import { datetimeValue, idSuffix, nowMs, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { autoNumberCounter, keepAutoNumbers } from './auto-number.ts';
import { recycleBin } from './record-bin.ts';
import { describeDefault, fillDescribeDefaults, fillSystemFields, filledOnCreate } from './system-fields.ts';
import { lowercase, mastersOf, objectKey, seedLayer, type SeedInput, type SeedLayer } from './record-seed.ts';
import { carryChanges, type Snapshot } from './record-carry.ts';
import { RunLayer, type Version } from './record-run.ts';

export type { Snapshot } from './record-carry.ts';

/** The fields of a stored record, by lowercase name. */
export type StoredFields = Map<string, { name: string; value: Value }>;

/**
 * A record as the org stores it. Never changed in place: layers, marks and carried copies share it.
 * Change one through `RecordStore.update`.
 */
export interface StoredRecord {
  /** The record's Id: the one it was stored under. */
  readonly id: string;
  describe: SObjectDescribe;
  fields: StoredFields;
  /** In the recycle bin: a deleted record keeps its Id (case dml/008). */
  deleted: boolean;
  deletedBy?: string; // the user who deleted it: only they, or one with Modify All, may undelete it (cases tests/Tst_Sharing)
  /** The master record whose deletion took this one with it: undeleting that record brings it back (case soql/129). */
  cascadeOf?: string;
  /** The records this one's delete took with it by name, and the lookups it cleared: what its undelete brings back. */
  cascaded?: readonly string[];
  unlinked?: readonly { id: string; key: string }[];
  /** Emptied from the recycle bin: still a deleted row to an ALL ROWS query, but it can no longer be undeleted or emptied (case dml/303). */
  emptied?: true;
}

export { lowercase, seedLayer, type SeedInput, type SeedLayer };

/** An opaque point to roll the store back to. */
declare const markBrand: unique symbol;
export interface Mark {
  readonly [markBrand]: true;
}

/** The Id ranges: the three characters after the key prefix tell who made the Id. */
export const DML_ID_RANGE = '5B0';
export const SEED_ID_RANGE = '5B1';
export const USER_ID_RANGE = '5B2';

/** How a write is stored: with the system fields (the default), or as it is. */
export interface WriteOptions {
  /** Store the fields exactly as given: no audit fields, defaults or decimal places. */
  asIs?: boolean;
  /** The time of the save, when several writes share one clock (a DML call's rows); else now. */
  now?: Value;
}

/** What a store needs from the run around it. */
export interface StoreOptions {
  /** The Id of the user a save is by now: the `runAs` user inside `runAs`. Without it system fields are stamped with no user. */
  runningUser?: () => string;
  /** The Id and auto number counters, kept outside the store so that no copy of it rewinds them: a live org's, which a rolled-back transaction leaves advanced. */
  ids?: Map<string, number>;
  /** The org default time zone's offset from GMT at a time, in ms, which an auto number's date tokens read; 0 without it. */
  orgOffset?: (now: number) => number;
}

export interface RecordStore {
  /** A stored record by Id (deleted ones too), or nothing. Read-only: change it with `update`. */
  get(id: string): Readonly<StoredRecord> | undefined;
  /** The object's live rows, in the order they were stored; with `deleted: true` the recycle bin too. Found by the describe's canonical (lowercase) name. */
  rowsOf(describe: SObjectDescribe, opts?: { deleted?: boolean }): readonly Readonly<StoredRecord>[];
  /**
   * Stores a new record and returns its Id: minted, unless `id` is given. The record is stored with what the describe alone
   * gives every record (system-fields.ts): audit fields, owner, checkbox and picklist defaults, decimal places. `asIs`
   * stores it as it is, for what the platform writes with its own values (setup rows, jobs, records it creates).
   * Each auto number field takes its next number, whatever value the record carries (`asIs` keeps a given one); a field
   * whose text cannot be made is left without a value.
   */
  insert(describe: SObjectDescribe, fields: StoredFields, opts?: WriteOptions & { id?: string }): string;
  /** Hands `fn` a private copy of the record's fields and stores the result in the record's place, with the modified fields stamped; `asIs` stores what `fn` leaves. */
  update(id: string, fn: (fields: StoredFields) => void, opts?: WriteOptions): void;
  /**
   * Moves the record and its master-detail children to the recycle bin; returns every Id deleted, the record first. `cascadeOf`
   * is a deleted record whose delete takes this one with it, so that record's undelete brings it back.
   */
  delete(id: string, cascadeOf?: string): string[];
  /** Clears a lookup (the field's lowercase name) that names a deleted record, until that record is undeleted. */
  unlink(childId: string, field: string, deletedId: string): void;
  /** Whether the store may hold a row of the object: false means none was ever stored, so there is no need to describe it. */
  holdsRows(object: string): boolean;
  /** Brings the record back with the children its delete cascaded to; returns every Id restored. */
  undelete(id: string): string[];
  /** Empties a record of the recycle bin (with the children its delete cascaded to); returns every Id emptied. A record that is not in the bin is left alone. */
  empty(id: string): string[];
  /** Removes the record with no trace, the recycle bin included. */
  purge(id: string): void;
  /** A new Id of the key prefix, in the DML range. The counter is never rolled back. */
  mint(keyPrefix: string): string;
  /** Gives a new record the values the describe defaults for the fields it does not set, in place. */
  fillDefaults(describe: SObjectDescribe, fields: StoredFields, user: string): void;
  /** Whether the describe says the field is filled when a record is created. */
  filledOnCreate(field: FieldDescribe): boolean;
  /** The value the describe alone defaults a field to on create, if any. */
  describeDefault(field: FieldDescribe, user: string): Value | undefined;
  /** The store as it is now. Costs what the run has changed, not the seed. */
  mark(): Mark;
  /** Restores the store to a mark: everything done after it is undone, whatever marks were taken since. Id counters stay. */
  rollback(mark: Mark): void;
  /** The entries the run layer holds, records and index entries: what `mark` and `copy` copy. */
  runSize(): number;
  /** A store of its own with the same records, for a test method that starts from @TestSetup's. Copies the run layer only. The copy is by the run `next` gives, else the same. */
  copy(next?: StoreOptions): RecordStore;
  /** What the run changed, deletions too, and the Id counters: what moves over another seed and schema (`restoreStore`). */
  snapshot(): Snapshot;
}

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/** The rows of an object as `rowsOf` gives them, live or with the recycle bin, until one of them changes. */
interface Rows {
  live?: readonly StoredRecord[];
  all?: readonly StoredRecord[];
}

/** The rows of the objects a seed layer's runs have left alone, shared by those runs. */
const SEED_ROWS = new WeakMap<SeedLayer, Map<string, readonly StoredRecord[]>>();

function seedRows(seed: SeedLayer, object: string): readonly StoredRecord[] {
  let held = SEED_ROWS.get(seed);
  if (!held) SEED_ROWS.set(seed, (held = new Map()));
  let rows = held.get(object);
  if (!rows) held.set(object, (rows = (seed.byObject.get(object) ?? []).map((id) => seed.byId.get(id)!)));
  return rows;
}

/** A store over a seed: a list of seed records (the layer is built once per list) or a layer. */
export function createOrgStore(seed: readonly SeedInput[] | SeedLayer = [], options: StoreOptions = {}): RecordStore {
  const layer = Array.isArray(seed) ? seedLayer(seed as readonly SeedInput[], (r) => r) : (seed as SeedLayer);
  return build(layer, (changed) => new RunLayer(changed), options.ids ?? new Map(), options);
}

/** The store over a seed layer, a run layer and the Id counters it shares. */
function build(seed: SeedLayer, start: (changed: (object: string) => void) => RunLayer, made: Map<string, number>, options: StoreOptions): RecordStore {
  const kept = new Map<string, Rows>();
  const forget = (object: string): void => void kept.delete(object);
  const run = start(forget);
  // A rollback keeps the count, and a copy of the store starts over (cases dml/373, tests/Tst_AutoNumber), unless a live org keeps it.
  const numbers = autoNumberCounter(options.orgOffset, options.ids && { last: options.ids, records: (d) => api.rowsOf(d, { deleted: true }) });

  /** Gives a record about to be stored what every saved record has (system-fields.ts), unless it is written as it is. */
  const stamp = (describe: SObjectDescribe, fields: StoredFields, insert: boolean, write?: WriteOptions): void => {
    if (write?.asIs) return;
    fillSystemFields(describe, fields, { user: options.runningUser?.() ?? '', now: write?.now ?? datetimeValue(nowMs()), insert });
  };

  const get = (id: string): StoredRecord | undefined => {
    const own = run.get(id);
    return own === undefined ? seed.byId.get(id) : (own ?? undefined);
  };

  /** A private copy of a stored record, put in the run layer in its place. The caller changes it before anything reads the store. */
  const own = (id: string): StoredRecord => {
    const rec = get(id)!;
    const copy: StoredRecord = { ...rec, fields: new Map(rec.fields) };
    run.put(copy);
    return copy;
  };

  /** The records that name `id` in a master-detail field, deleted ones too. */
  const childrenOf = (id: string): string[] => {
    const ids = new Set<string>(seed.children.get(id));
    for (const c of run.childrenOf(id)) ids.add(c);
    return [...ids].filter((c) => {
      const rec = get(c);
      return rec !== undefined && mastersOf(rec).includes(id);
    });
  };

  const bin = recycleBin({ get, own, childrenOf, runningUser: () => options.runningUser?.() });

  const mint = (prefix: string): string => {
    for (;;) {
      const n = (made.get(prefix) ?? 0) + 1;
      made.set(prefix, n);
      let digits = '';
      for (let k = n; k > 0; k = Math.floor(k / 62)) digits = BASE62[k % 62] + digits;
      const id15 = `${prefix}${DML_ID_RANGE}${digits.padStart(9, '0')}`;
      const id = id15 + idSuffix(id15);
      if (!get(id)) return id;
    }
  };

  const api: RecordStore = {
    get,
    rowsOf(describe, opts) {
      const key = objectKey(describe);
      if (run.leaves(key)) return seedRows(seed, key);
      const which = opts?.deleted === true ? 'all' : 'live';
      let known = kept.get(key);
      if (!known) kept.set(key, (known = {}));
      const held = known[which];
      if (held) return held;
      const rows: StoredRecord[] = [];
      const take = (rec: StoredRecord | undefined): void => {
        if (rec && (which === 'all' || !rec.deleted)) rows.push(rec);
      };
      // A seed record the run changed is read from the run layer, in the place it had.
      for (const id of seed.byObject.get(key) ?? []) take(get(id));
      for (const id of run.idsOf(key)) if (!seed.byId.has(id)) take(get(id));
      known[which] = rows;
      return rows;
    },
    insert(describe, fields, opts) {
      if (opts?.id !== undefined && get(opts.id)) throw new Error(`the org store already holds ${opts.id}`);
      if (opts?.id === undefined && !describe.keyPrefix) throw new Error(`${describe.name} has no key prefix to mint an Id from`);
      const id = opts?.id ?? mint(describe.keyPrefix!);
      // The caller's map is not changed: a stored record is the store's own.
      const stored: StoredFields = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
      stamp(describe, stored, true, opts);
      numbers.fill(describe, stored, opts);
      run.put({ id, describe, fields: stored, deleted: false });
      return id;
    },
    update(id, fn, opts) {
      const rec = get(id);
      if (!rec) throw new Error(`the org store has no record ${id}`);
      const fields: StoredFields = new Map();
      for (const [k, slot] of rec.fields) fields.set(k, { ...slot });
      fn(fields);
      if (!opts?.asIs) keepAutoNumbers(rec, fields);
      stamp(rec.describe, fields, false, opts);
      run.put({ ...rec, fields });
    },
    delete: bin.delete,
    undelete: bin.undelete,
    empty: bin.empty,
    unlink: bin.unlink,
    holdsRows(object) {
      const key = lowercase(object);
      return seed.byObject.has(key) || run.holds(key);
    },
    purge(id) {
      const rec = get(id);
      if (rec) run.purge(rec, seed.byId.has(id));
    },
    fillDefaults: fillDescribeDefaults,
    filledOnCreate,
    describeDefault,
    mint,
    runSize: () => run.size(),
    mark: () => run.mark() as unknown as Mark,
    rollback: (mark) => run.rollback(mark as unknown as Version),
    copy(next) {
      const its = next ?? options;
      return build(seed, (changed) => run.copy(changed), its.ids ?? new Map(made), its);
    },
    snapshot() {
      const changes = [...run.entries()].map(([id, record]) => ({ id, record, base: seed.byId.get(id) }));
      return { changes, counters: new Map(made) };
    },
  };
  return api;
}

/** A store of a snapshot's changes over another seed and its describes; `warnings` says what could not be carried. */
export function restoreStore(snapshot: Snapshot, seed: SeedLayer, describeOf: (sobject: string) => SObjectDescribe | undefined, options: StoreOptions = {}): { store: RecordStore; warnings: string[] } {
  const { entries, warnings } = carryChanges(snapshot, seed, describeOf);
  const start = (changed: (object: string) => void): RunLayer => {
    const run = new RunLayer(changed);
    for (const [id, rec] of entries) {
      const held = seed.byId.get(id);
      if (rec) run.put(rec);
      else if (held) run.purge(held, true);
    }
    return run;
  };
  const made = options.ids ?? new Map<string, number>();
  for (const [prefix, n] of snapshot.counters) made.set(prefix, Math.max(n, made.get(prefix) ?? 0));
  return { store: build(seed, start, made, options), warnings };
}
