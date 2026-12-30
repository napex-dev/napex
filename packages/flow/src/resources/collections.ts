// Flow runner: the collections and records a flow's variables hold, as Apex values: the records and the items of a record or a collection.

import { sobjectOf, type ApexObject, type Value } from '@napex/apex-model';

export function recordsIn(v: Value): ApexObject[] {
  if (v?.t !== 'Ref') return [];
  if (sobjectOf(v.v)) return [v.v];
  return ((v.v.native as { items?: Value[] }).items ?? []).flatMap((item) => (item?.t === 'Ref' ? [item.v] : []));
}

export function itemsOf(v: Value): Value[] {
  return v?.t === 'Ref' ? ((v.v.native as { items?: Value[] } | undefined)?.items ?? []) : [];
}

export const isCollection = (v: Value): boolean => v?.t === 'Ref' && Array.isArray((v.v.native as { items?: Value[] } | undefined)?.items);
