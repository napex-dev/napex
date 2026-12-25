// Map<Id,SObject> keyed by the Id of each record in a List (cases collections/035-037, 043).

import { nullPointer, sobjectOf, type NativeContext, type Value } from '@napex/apex-model';
import type { HashStore } from './collections-store.ts';

function recordId(rec: Value): Value | undefined {
  const state = rec?.t === 'Ref' ? sobjectOf(rec.v) : undefined;
  return state ? (state.fields.get('id')?.value ?? null) : undefined;
}

export function putRecordsById(ctx: NativeContext, store: HashStore, rows: Value[]): boolean {
  let sawNullId = false;
  for (const rec of rows) {
    const id = recordId(rec);
    if (id === undefined) throw nullPointer();
    if (id === null) sawNullId = true;
    store.put(ctx, id, rec);
  }
  return sawNullId;
}
