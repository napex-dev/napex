// Map.putAll(List): each record under its Id, in a map with Id or String keys (cases collections/043, 100, 101, 230-233).

import { asString, NotImplementedError, nullPointer, sobjectOf, type NativeContext, type Value } from '@napex/apex-model';
import type { HashStore } from './collections-store.ts';

function recordId(rec: Value): Value | undefined {
  const state = rec?.t === 'Ref' ? sobjectOf(rec.v) : undefined;
  return state ? (state.fields.get('id')?.value ?? null) : undefined;
}

export function putRecordsById(ctx: NativeContext, store: HashStore, rows: Value[]): boolean {
  return putRecords(ctx, store, rows, (id) => id);
}

export function putRecordsByIdText(ctx: NativeContext, store: HashStore, rows: Value[]): void {
  putRecords(ctx, store, rows, (id, rec) => {
    if (rec?.t === 'Ref' && sobjectOf(rec.v)?.eventId !== undefined) throw new NotImplementedError('Map<String, X>.putAll(List) with a published platform event', ctx.loc);
    if (id !== null && id.t !== 'String') throw new NotImplementedError(`Map<String, X>.putAll(List) with a row whose Id is of type ${id.t}`, ctx.loc);
    return asString(id);
  });
}

function putRecords(ctx: NativeContext, store: HashStore, rows: Value[], keyOf: (id: Value, rec: Value) => Value): boolean {
  let sawNullId = false;
  for (const rec of rows) {
    const id = recordId(rec);
    if (id === undefined) throw nullPointer();
    if (id === null) sawNullId = true;
    store.put(ctx, keyOf(id, rec), rec);
  }
  return sawNullId;
}
