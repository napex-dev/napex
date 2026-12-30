// Flow runner: the collections and records a flow's variables hold, as Apex values: the records and the items of a record or a collection.

import { copySObjectState, sobjectOf, type ApexObject, type Value } from '@napex/apex-model';

export function recordsIn(v: Value): ApexObject[] {
  if (v?.t !== 'Ref') return [];
  if (sobjectOf(v.v)) return [v.v];
  return ((v.v.native as { items?: Value[] }).items ?? []).flatMap((item) => (item?.t === 'Ref' ? [item.v] : []));
}

export function itemsOf(v: Value): Value[] {
  return v?.t === 'Ref' ? ((v.v.native as { items?: Value[] } | undefined)?.items ?? []) : [];
}

export function withCopy(record: ApexObject): ApexObject {
  const state = sobjectOf(record);
  return state ? { ...record, fields: new Map(record.fields), native: copySObjectState(state, (v) => v) } : record;
}
