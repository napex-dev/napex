// The run's record store: made from the seed layer when first read, copied or restored for a later transaction.

import { offsetAt } from '@napex/apex-values';
import type { HeldStore, OrgHost, OrgRun } from '../run/run-state.ts';
import { runningUserId } from '../run/running-user.ts';
import { createRecordStore, restoreStore, seedLayer, type Mark, type RecordStore, type SeedLayer, type Snapshot, type StoreOptions, type StoredRecord } from './record-store.ts';

export { type Mark, type Snapshot, type StoredRecord } from './record-store.ts';

export class LazyStore implements HeldStore {
  made?: RecordStore;
  private start?: Mark;
  private readonly run: OrgRun;

  constructor(run: OrgRun) {
    this.run = run;
  }

  get records(): RecordStore {
    return this.made ?? this.hold(createRecordStore(seedOf(this.run.host), storeOptions(this.run)));
  }

  get started(): Mark {
    void this.records;
    return this.start!;
  }

  private hold(store: RecordStore): RecordStore {
    this.start = store.mark();
    return (this.made = store);
  }

  adopt(snapshot: Snapshot): string[] {
    if (this.made) return [];
    const { host } = this.run;
    const { store, warnings } = restoreStore(snapshot, seedOf(host), (name) => host.sobject(name), storeOptions(this.run));
    this.hold(store);
    return warnings;
  }

  copy(next: OrgRun): LazyStore {
    const copy = new LazyStore(next);
    if (this.made) copy.hold(this.made.copy(storeOptions(next)));
    return copy;
  }
}

export function atMark<T>(store: HeldStore, mark: Mark, read: () => T): T {
  const now = store.records.mark();
  store.records.rollback(mark);
  try {
    return read();
  } finally {
    store.records.rollback(now);
  }
}

export function atContextStart<T>(run: OrgRun, read: () => T): T {
  const context = run.user.contexts.at(-1)!;
  context.read ??= atMark(run.store, context.mark ?? run.store.started, read);
  return context.read as T;
}

const storeOptions = (run: OrgRun): StoreOptions => ({
  runningUser: () => runningUserId(run),
  orgOffset: (now) => offsetAt(orgZone(run), now),
  ids: run.host.idCounters(),
});

export function orgZone(run: OrgRun): string {
  const zone = rowsNamed(run, 'Organization')[0]?.fields.get('timezonesidkey')?.value;
  return zone?.t === 'String' ? zone.v : run.host.user().timeZone;
}

export function rowsNamed(run: OrgRun, sobject: string): readonly Readonly<StoredRecord>[] {
  const describe = run.host.sobject(sobject);
  return describe ? run.store.records.rowsOf(describe) : [];
}

function seedOf(host: OrgHost): SeedLayer {
  return seedLayer(host.orgData(), (r) => {
    const describe = host.sobject(r.sobject);
    if (!describe) throw new Error(`seed record of ${r.sobject}, which the schema does not have`);
    return { describe, id: r.id, fields: r.fields };
  });
}
