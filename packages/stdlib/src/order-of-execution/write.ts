// Order of execution, phase write: the two write adapters. Each row that passed the checks is stored in the org store, one row after the next, or for an `__e` object queued on the event bus.

import { enqueueEvent, isEventObject } from '../event-bus.ts';
import { withoutRollups } from '../parent-save.ts';
import { holdHistory } from './field-history.ts';
import { nextId, ownFields, remove, replaceFields, savedFields, sobject } from './rows.ts';
import { liveRows, type Attempt, type Phase } from './types.ts';

/** The event bus is the write adapter of an `__e` object: its rows are queued for delivery and never reach the org store. A row's Id is its place in the call. */
function publish(at: Attempt): void {
  for (const row of liveRows(at)) row.published = enqueueEvent(at.ctx, row.record, row.index + 1, at.now);
}

/**
 * Stores the rows the save checks left. A row a check failed is not stored: its error is on the attempt, and a failed row
 * undoes the attempt, which the save then repeats without it (cases triggers/007, 008).
 */
export const write: Phase = (at) => {
  const { ctx, store, describe: d } = at;
  if (isEventObject(d)) return publish(at);
  for (const row of liveRows(at)) {
    const insert = row.kind === 'insert';
    const id = insert ? (row.reserved ?? nextId(ctx, store, d)) : row.id!;
    if (row.kind === 'delete') remove(ctx, store, id);
    else if (row.kind === 'undelete') store.records.undelete(id);
    else {
      const before = d.trackedFields && !insert ? store.records.get(id)?.fields : undefined;
      const fields = savedFields({ ctx, store, describe: d, set: ownFields(row.record), insert, id, now: at.now, makeId: (x) => nextId(ctx, store, x) }, withoutRollups(d, sobject(row.incoming!).fields));
      // The store applies the system fields, by the running user and the call's clock.
      if (insert) store.records.insert(d, fields, { id, now: at.now });
      else store.records.update(id, (held) => replaceFields(held, fields), { now: at.now });
      if (d.trackedFields) holdHistory(ctx, store, d, id, before, at.now);
    }
    row.savedAs = id;
    if (row.kind !== 'delete') at.sameCall.add(id);
  }
};
