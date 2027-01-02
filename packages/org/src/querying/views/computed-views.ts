// Where a query's rows come from: the views the org computes when a query runs, and the org store's records for every other object. A new view is one entry of `VIEWS`.

import { NotImplementedError, isCustomMetadata, isEntityDefinition, isPlatformEvent, type FieldDescribe, type Query, type SObjectDescribe } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { reachesParent } from '../../formulas/index.ts';
import { entityRecord, fieldRecord, hiddenFromQuery, isEntityLookup, isFieldLookup, mdtTarget, type StoredRecord } from '../../records/index.ts';
import { activityViewRows, isActivityView } from './activity-views.ts';
import { customMetadataRows } from './custom-metadata-rows.ts';
import { entityRows, refuseEntityAggregate } from './entity-definitions.ts';
import { isEventBusSubscriber, refuseSubscriberAggregate, subscriberRows } from './event-bus-subscribers.ts';
import { accessRows, isUserRecordAccess, refuseAccessAggregate } from './user-record-access.ts';

interface View {
  of(d: SObjectDescribe): boolean;
  rows?(at: Asking, d: SObjectDescribe, q: Query): StoredRecord[];
  settled?: true;
  refuseAggregate?(at: Asking, q: Query): void;
  children?(at: Asking, d: SObjectDescribe, linkField: string, parentId: string, q: Query): StoredRecord[];
}

function entitlementProcessRows(at: Asking, d: SObjectDescribe, q: Query): StoredRecord[] {
  if (['Case', 'WorkOrder'].some((name) => at.sobject(name)?.entitlementProcesses?.length)) throw new NotImplementedError("a query of SlaProcess, the project's entitlement processes", at.loc);
  return at.run.store.records.rowsOf(d, { deleted: q.allRows }).filter((r) => !hiddenFromQuery(r, q));
}

const VIEWS: readonly View[] = [
  { of: isCustomMetadata, rows: (at, d) => customMetadataRows(at, d) },
  { of: isEntityDefinition, rows: entityRows, settled: true, refuseAggregate: refuseEntityAggregate },
  { of: isEventBusSubscriber, rows: subscriberRows, refuseAggregate: refuseSubscriberAggregate },
  { of: isUserRecordAccess, rows: accessRows, refuseAggregate: refuseAccessAggregate },
  { of: (d) => d.name === 'SlaProcess', rows: entitlementProcessRows },
  { of: (d) => isActivityView(d.name), children: activityViewRows },
];

export const settlesItsRows = (d: SObjectDescribe): boolean => !!viewOf(d)?.settled;

const viewOf = (d: SObjectDescribe): View | undefined => VIEWS.find((v) => v.of(d));

export function namedInFrom(d: SObjectDescribe): boolean {
  const view = viewOf(d);
  return !isPlatformEvent(d) && (!view || !!view.rows);
}

export function refuseViewAggregate(at: Asking, d: SObjectDescribe, q: Query): void {
  viewOf(d)?.refuseAggregate?.(at, q);
}

export function sourceRows(at: Asking, d: SObjectDescribe, q: Query): StoredRecord[] {
  return viewOf(d)?.rows?.(at, d, q) ?? at.run.store.records.rowsOf(d, { deleted: q.allRows }).filter((r) => !hiddenFromQuery(r, q));
}

export function rowsById(at: Asking, d: SObjectDescribe, q: Query): (id: string) => StoredRecord | undefined {
  if (viewOf(d)?.rows) {
    const rows = new Map(sourceRows(at, d, q).map((r) => [r.id, r]));
    return (id) => rows.get(id);
  }
  return (id) => {
    const r = at.run.store.records.get(id);
    return r && (q.allRows || !r.deleted) && !hiddenFromQuery(r, q) ? r : undefined;
  };
}

export function childRows(at: Asking, d: SObjectDescribe, link: FieldDescribe, parentId: string, q: Query): StoredRecord[] {
  const view = viewOf(d);
  if (view?.children) return view.children(at, d, link.name, parentId, q);
  return at.access.readable(d, sourceRows(at, d, q).filter((r) => r.fields.get(link.name.toLowerCase())?.value?.v === parentId));
}

export function parentRow(at: Asking, r: StoredRecord, lookup: FieldDescribe, allRows?: boolean): StoredRecord | undefined {
  const id = r.fields.get(lookup.name.toLowerCase())?.value;
  if (id?.t !== 'String') return undefined;
  if (isEntityLookup(lookup)) return entityRecord(at.run, id, at.loc) ?? undefined;
  if (isFieldLookup(lookup)) return fieldRecord(at.run, r.describe, (f) => r.fields.get(f.name.toLowerCase())?.value ?? null, id) ?? undefined;
  const metadata = mdtTarget(lookup);
  if (metadata) {
    const type = at.sobject(metadata);
    return type && customMetadataRows(at, type).find((x) => x.id === id.v);
  }
  const parent = at.run.store.records.get(id.v);
  return parent && (!parent.deleted || allRows) && reachesParent(r, lookup, parent) ? parent : undefined;
}
