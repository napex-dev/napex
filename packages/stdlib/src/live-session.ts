// What a live org puts in a transaction before its code runs: the chosen user's records and the named callout mock (docs/explanation/design/preview.md).

import type { NativeContext, SeedRecord, Value } from '@napex/plugin-api';
import { calloutState } from './callouts.ts';
import { orgStore } from './org-store.ts';

/** Saves the records the store does not hold yet, under their own Ids. */
export function ensureRecords(ctx: NativeContext, records: readonly SeedRecord[]): void {
  const { records: store } = orgStore(ctx);
  for (const r of records) {
    if (!store.get(r.id)) store.insert(ctx.sobject(r.sobject)!, new Map(r.fields.map((f) => [f.name.toLowerCase(), f])), { id: r.id });
  }
}

/** Answers the transaction's callouts with what `make` gives, called at the first one. */
export function setLiveCalloutMock(ctx: NativeContext, make: () => Value): void {
  calloutState(ctx).liveMock = make;
}
