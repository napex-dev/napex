// The rows a query reads before WHERE: the custom metadata records, the EventBusSubscriber and UserRecordAccess rows computed when it runs, or the org store's records.

import type { NativeContext, Query, SObjectDescribe } from '@napex/plugin-api';
import { isEventBusSubscriber, subscriberRows } from './event-bus-subscribers.ts';
import { accessRows, isUserRecordAccess } from './user-record-access.ts';
import { customMetadataRows } from './metadata.ts';
import { orgStore, type StoredRecord } from './org-store.ts';
import { hiddenFromQuery } from './setup-rows.ts';

/** The records of the object a query names in FROM, before its WHERE, ORDER BY and LIMIT. */
export function candidateRows(ctx: NativeContext, d: SObjectDescribe, q: Query): StoredRecord[] {
  if (/__mdt$/i.test(d.name)) return customMetadataRows(ctx, d);
  if (isEventBusSubscriber(d)) return subscriberRows(ctx, d, q);
  if (isUserRecordAccess(d)) return accessRows(ctx, d, q);
  return orgStore(ctx).records.rowsOf(d, { deleted: q.allRows }).filter((r) => !hiddenFromQuery(r, q));
}
