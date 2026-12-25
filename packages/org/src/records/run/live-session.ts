// What a live org puts in a transaction before its code runs: the chosen user's records and the named callout mock (docs/explanation/design/preview.md).

import type { SeedRecord, Value } from '@napex/apex-model';
import type { OrgRun } from './run-state.ts';

const AUDIT = new Set(['CreatedById', 'LastModifiedById', 'CreatedDate', 'LastModifiedDate', 'SystemModstamp']);

export function ensureRecords(run: OrgRun, records: readonly SeedRecord[]): void {
  const { records: store } = run.store;
  for (const r of records) {
    if (store.get(r.id)) continue;
    store.insert(run.host.sobject(r.sobject)!, new Map(r.fields.map((f) => [f.name.toLowerCase(), f])), { id: r.id });
    const audit = r.fields.filter((f) => AUDIT.has(f.name));
    if (audit.length) store.update(r.id, (held) => void audit.forEach((f) => held.set(f.name.toLowerCase(), f)), { asIs: true });
  }
}

export function setLiveCalloutMock({ callouts }: OrgRun, make: () => Value): void {
  callouts.liveMock = make;
}
