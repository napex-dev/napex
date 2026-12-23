// The run's record store as plugins reach it: the run-state adapter over a RecordStore.

import type { NativeContext } from '@napex/plugin-api';
import { offsetAt } from './date-zones.ts';
import { createOrgStore, restoreStore, seedLayer, type Mark, type RecordStore, type SeedLayer, type Snapshot, type StoreOptions, type StoredRecord } from './record-store.ts';
import { runningUserId } from './userinfo.ts';

// A stored record is never changed in place: marks and carried copies share it. Change one through `RecordStore.update`.
export { createOrgStore, DML_ID_RANGE, SEED_ID_RANGE, USER_ID_RANGE, type Mark, type RecordStore, type SeedInput, type Snapshot, type StoredRecord } from './record-store.ts';

/** The run's records, and the savepoints set so far, oldest first. */
export interface OrgStore {
  /** The marks of the savepoints set so far. */
  savepoints: Mark[];
  /** Parents whose parent save was refused, each with the mark their roll-ups are read from until that save ends (parent-save.ts). */
  heldRollups?: Map<string, Mark>;
  /** The records (record-store.ts). Roll back with `records.rollback(mark)`. */
  readonly records: RecordStore;
}

/** The OrgStore of a RecordStore. */
class OrgStoreState implements OrgStore {
  savepoints: Mark[] = [];
  heldRollups?: Map<string, Mark>;
  readonly records: RecordStore;
  constructor(records: RecordStore) {
    this.records = records;
  }
}

/** Runs `read` over the records as they were at `mark`, then puts the store back as it was. `read` must not change the store. */
export function atMark<T>(store: OrgStore, mark: Mark, read: () => T): T {
  const now = store.records.mark();
  store.records.rollback(mark);
  try {
    return read();
  } finally {
    store.records.rollback(now);
  }
}

/** The run-state key of the org's records. */
const STORE = { name: 'OrgStore' };

/** The run's records. SOQL reads them too. */
export function orgStore(ctx: NativeContext): OrgStore {
  return storeState(ctx, () => createOrgStore(seedOf(ctx), storeOptions(ctx)));
}

function storeState(ctx: NativeContext, make: () => RecordStore): OrgStore {
  // Each test method sees the records its class's @TestSetup made; savepoints do not carry over.
  return ctx.runState(
    STORE,
    (): OrgStore => new OrgStoreState(make()),
    (s): OrgStore => new OrgStoreState(s.records.copy(storeOptions(ctx))),
  );
}

/** Starts a run that has not read its records yet with a snapshot's changes over its seed (a live org after a code edit, docs/explanation/design/preview.md). Returns what could not be carried. */
export function adoptRecords(ctx: NativeContext, snapshot: Snapshot): string[] {
  let warnings: string[] = [];
  storeState(ctx, () => {
    const restored = restoreStore(snapshot, seedOf(ctx), (name) => ctx.sobject(name), storeOptions(ctx));
    warnings = restored.warnings;
    return restored.store;
  });
  return warnings;
}

/** The records of carried states, to adopt under edited source, and the rest of the states; undefined when they hold no records. */
export function splitRecords<S extends { value: unknown }>(states: ReadonlyMap<object, S>): { records: Snapshot; rest: Map<object, S> } | undefined {
  const held = states.get(STORE);
  if (!held) return undefined;
  const rest = new Map(states);
  rest.delete(STORE);
  return { records: (held.value as OrgStore).records.snapshot(), rest };
}

/** What the store takes from the run: the user a save is by (the `runAs` user inside `runAs`), the org default zone's offset, and a live org's counters. */
const storeOptions = (ctx: NativeContext): StoreOptions => ({
  runningUser: () => runningUserId(ctx),
  orgOffset: (now) => offsetAt(orgZone(ctx), now),
  ids: ctx.idCounters?.(),
});

/** The org default time zone: the Organization row's, else the run's own user's. */
function orgZone(ctx: NativeContext): string {
  const zone = rowsNamed(ctx, 'Organization')[0]?.fields.get('timezonesidkey')?.value;
  return zone?.t === 'String' ? zone.v : ctx.user().timeZone;
}

/** The live rows of the object a name gives, found through the describe the context resolves. An object the mirror lacks has none. */
export function rowsNamed(ctx: NativeContext, sobject: string): readonly Readonly<StoredRecord>[] {
  const describe = ctx.sobject(sobject);
  return describe ? orgStore(ctx).records.rowsOf(describe) : [];
}

/** The seed layer of the run's existing records (docs/explanation/design/data.md), built once per list. */
function seedOf(ctx: NativeContext): SeedLayer {
  return seedLayer(ctx.orgData(), (r) => {
    const describe = ctx.sobject(r.sobject);
    if (!describe) throw new Error(`seed record of ${r.sobject}, which the schema does not have`);
    return { describe, id: r.id, fields: r.fields };
  });
}
