// Flow runner: the collections and records a flow's variables hold, as Apex values: the kind of a value, the records and the items of a record or a collection, and which items came in a collection from Apex.

import { copySObjectState, sobjectOf, temporalOf, type ApexObject, type Value } from '@napex/apex-model';

export const kindOf = (v: Value): string => temporalOf(v)?.kind ?? v?.t ?? 'null';

export function recordsIn(v: Value): ApexObject[] {
  if (v?.t !== 'Ref') return [];
  if (sobjectOf(v.v)) return [v.v];
  return itemsOf(v).flatMap((item) => (item?.t === 'Ref' ? [item.v] : []));
}

const heldItems = (v: Value): Value[] | undefined => (v?.t === 'Ref' ? (v.v.native as { items?: Value[] } | undefined)?.items : undefined);

export const itemsOf = (v: Value): Value[] => heldItems(v) ?? [];

export const isCollection = (v: Value): boolean => heldItems(v) !== undefined;

const given = new WeakSet<ApexObject>();

export function noteGivenItems(values: Iterable<Value>): void {
  for (const value of values) for (const item of itemsOf(value)) if (item?.t === 'Ref') given.add(item.v);
}

export const holdsGivenItem = (items: readonly Value[]): boolean => items.some((item) => item?.t === 'Ref' && given.has(item.v));

export function copyToCollect(v: Value): Value {
  if (v?.t !== 'Ref') return v;
  const copy = withCopy(v.v);
  if (given.has(v.v)) given.add(copy);
  return { t: 'Ref', v: copy };
}

export function withCopy(record: ApexObject): ApexObject {
  const state = sobjectOf(record);
  return state ? { ...record, fields: new Map(record.fields), native: copySObjectState(state, (v) => v) } : record;
}
