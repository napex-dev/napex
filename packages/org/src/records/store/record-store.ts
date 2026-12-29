// The org store's interface: a frozen seed layer shared by every run, a run layer of what the run changed, merged on read (docs/explanation/design/data.md).

import { datetimeValue, idSuffix, nowMs, string, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { autoNumberCounter, keepAutoNumbers } from './auto-number.ts';
import { recycleBin } from './record-bin.ts';
import { describeDefault, fillDescribeDefaults, fillSystemFields, filledOnCreate } from './system-fields.ts';
import { lowercase, mastersOf, objectKey, seedHolders, seedLayer, type SeedInput, type SeedLayer } from './record-seed.ts';
import { carryChanges, type Snapshot } from './record-carry.ts';
import { type StoredFields, type StoredRecord, DML_ID_RANGE, type WriteOptions } from './stored-record.ts';
import { RunLayer, type Version } from './record-run.ts';
import { indexEntries } from './unique-values.ts';

export type { Snapshot } from './record-carry.ts';
export { type StoredFields, type StoredRecord, STANDARD_PRICEBOOK_ID } from './stored-record.ts';

export { seedLayer, type SeedInput, type SeedLayer };

declare const markBrand: unique symbol;
export interface Mark {
  readonly [markBrand]: true;
}

export interface StoreOptions {
  runningUser?: () => string;
  ids?: Map<string, number>;
  orgOffset?: (now: number) => number;
}

export interface RecordStore {
  get(id: string): Readonly<StoredRecord> | undefined;
  untouched(id: string): boolean;
  rowsOf(describe: SObjectDescribe, opts?: { deleted?: boolean }): readonly Readonly<StoredRecord>[];
  holdersOf(entry: string): readonly Readonly<StoredRecord>[];
  insert(describe: SObjectDescribe, fields: StoredFields, opts?: WriteOptions & { id?: string }): string;
  update(id: string, fn: (fields: StoredFields) => void, opts?: WriteOptions): void;
  delete(id: string, cascadeOf?: string): string[];
  unlink(childId: string, field: string, deletedId: string): void;
  holdsRows(object: string): boolean;
  undelete(id: string): string[];
  empty(id: string): string[];
  purge(id: string): void;
  mint(keyPrefix: string): string;
  fillDefaults(describe: SObjectDescribe, fields: StoredFields, user: string): void;
  filledOnCreate(field: FieldDescribe): boolean;
  describeDefault(field: FieldDescribe, user: string): Value | undefined;
  mark(): Mark;
  rollback(mark: Mark): void;
  runSize(): number;
  copy(next?: StoreOptions): RecordStore;
  snapshot(): Snapshot;
}

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

interface Rows {
  live?: readonly StoredRecord[];
  all?: readonly StoredRecord[];
}

const SEED_ROWS = new WeakMap<SeedLayer, Map<string, readonly StoredRecord[]>>();

function seedRows(seed: SeedLayer, object: string): readonly StoredRecord[] {
  let held = SEED_ROWS.get(seed);
  if (!held) SEED_ROWS.set(seed, (held = new Map()));
  let rows = held.get(object);
  if (!rows) held.set(object, (rows = (seed.byObject.get(object) ?? []).map((id) => seed.byId.get(id)!)));
  return rows;
}

export function createRecordStore(seed: readonly SeedInput[] | SeedLayer = [], options: StoreOptions = {}): RecordStore {
  const layer = Array.isArray(seed) ? seedLayer(seed as readonly SeedInput[], (r) => r) : (seed as SeedLayer);
  return build(layer, (changed) => new RunLayer(changed), options.ids ?? new Map(), options);
}

function build(seed: SeedLayer, start: (changed: (object: string) => void) => RunLayer, made: Map<string, number>, options: StoreOptions): RecordStore {
  const kept = new Map<string, Rows>();
  const forget = (object: string): void => void kept.delete(object);
  const run = start(forget);
  const numbers = autoNumberCounter(options.orgOffset, { last: options.ids ?? new Map(), records: (d) => (options.ids ? api.rowsOf(d, { deleted: true }) : seedRows(seed, objectKey(d))) });

  const stamp = (describe: SObjectDescribe, fields: StoredFields, insert: boolean, write?: WriteOptions): void => {
    if (write?.asIs) return;
    fillSystemFields(describe, fields, { user: options.runningUser?.() ?? '', now: write?.now ?? datetimeValue(nowMs()), insert });
  };

  const get = (id: string): StoredRecord | undefined => {
    const own = run.get(id);
    return own === undefined ? seed.byId.get(id) : (own ?? undefined);
  };

  const own = (id: string): StoredRecord => {
    const rec = get(id)!;
    const copy: StoredRecord = { ...rec, fields: new Map(rec.fields) };
    run.put(copy);
    return copy;
  };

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
    untouched: (id) => seed.byId.has(id) && run.get(id) === undefined,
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
      for (const id of seed.byObject.get(key) ?? []) take(get(id));
      for (const id of run.idsOf(key)) if (!seed.byId.has(id)) take(get(id));
      known[which] = rows;
      return rows;
    },
    holdersOf(entry) {
      const out: StoredRecord[] = [];
      for (const id of new Set([...seedHolders(seed, entry), ...run.holdersOf(entry)])) {
        const rec = get(id);
        if (rec && !rec.deleted && indexEntries(rec.describe, rec.fields).includes(entry)) out.push(rec);
      }
      return out;
    },
    insert(describe, fields, opts) {
      if (opts?.id !== undefined && get(opts.id)) throw new Error(`the org store already holds ${opts.id}`);
      if (opts?.id === undefined && !describe.keyPrefix) throw new Error(`${describe.name} has no key prefix to mint an Id from`);
      const id = opts?.id ?? mint(describe.keyPrefix!);
      const stored: StoredFields = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
      if (!opts?.asIs && !stored.has('id')) stored.set('id', { name: 'Id', value: string(id) });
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
