// Flow runner: the collections and records a flow's variables hold, as Apex values: the items of a record or a collection, and a new collection.

import { ref, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

/** The records a value holds: the record itself, the items of a collection, none for null. */
export function recordsIn(v: Value): ApexObject[] {
  if (v?.t !== 'Ref') return [];
  if (sobjectOf(v.v)) return [v.v];
  return ((v.v.native as { items?: Value[] }).items ?? []).flatMap((item) => (item?.t === 'Ref' ? [item.v] : []));
}

/** The items of a collection value; none for null or anything that is not a collection. */
export function itemsOf(v: Value): Value[] {
  return v?.t === 'Ref' ? ((v.v.native as { items?: Value[] } | undefined)?.items ?? []) : [];
}

/** A new `List<Object>` of the records. */
export function listOfRecords(ctx: NativeContext, object: string, records: readonly ApexObject[]): Value {
  const list = ctx.construct({ name: 'List', args: [{ name: object, args: [] }] }, []);
  for (const r of records) ctx.call(list, 'add', [ref(r)]);
  return list;
}
