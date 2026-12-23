// Map<Id,SObject> keyed by the Id of each record in a List (cases collections/035-037, 043).

import { nullPointer, sobjectOf, type NativeContext, type Value } from '@napex/plugin-api';
import type { HashStore } from './collections-store.ts';

/** The record's Id: null when unsaved, undefined when the value is not an SObject. */
export function recordId(rec: Value): Value | undefined {
  const state = rec?.t === 'Ref' ? sobjectOf(rec.v) : undefined;
  return state ? (state.fields.get('id')?.value ?? null) : undefined;
}

/**
 * putAll(List): each record replaces the entry of its Id. Unlike the Map
 * constructor, duplicates replace and a null Id is a key like any other
 * (case collections/043). Returns whether a record had a null Id.
 */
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
