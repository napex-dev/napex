// Flow runner: the collections and records a flow's variables hold, as Apex values: the records and the items of a record or a collection.

import { sobjectOf, type ApexObject, type Value } from '@napex/apex-model';

export function recordsIn(v: Value): ApexObject[] {
  if (v?.t !== 'Ref') return [];
  if (sobjectOf(v.v)) return [v.v];
  return itemsOf(v).flatMap((item) => (item?.t === 'Ref' ? [item.v] : []));
}

const heldItems = (v: Value): Value[] | undefined => (v?.t === 'Ref' ? (v.v.native as { items?: Value[] } | undefined)?.items : undefined);

export const itemsOf = (v: Value): Value[] => heldItems(v) ?? [];

export const isCollection = (v: Value): boolean => heldItems(v) !== undefined;
