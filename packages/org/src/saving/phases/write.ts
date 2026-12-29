// Order of execution, phase write: the two write adapters. Each row that passed the checks is stored in the org store, one row after the next, or for an `__e` object queued on the event bus.

import { isPlatformEvent } from '@napex/apex-model';
import { noteFieldGrantChange } from '../checks/field-grant-changes.ts';
import { enqueueEvent } from '../platform-events/event-bus.ts';
import { withoutRollups } from '../parents/parent-rollups.ts';
import { holdHistory } from '../order-of-execution/field-history.ts';
import { nextId, ownFields, remove, replaceFields, savedFields, sobject } from '../order-of-execution/rows.ts';
import { liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';

function publish(at: Attempt): void {
  for (const row of liveRows(at)) row.published = enqueueEvent(at.host.run, row.record, row.index + 1, at.now);
}

export const write: Phase = (at) => {
  const { host, store, describe: d } = at;
  if (isPlatformEvent(d)) return publish(at);
  for (const row of liveRows(at)) {
    const insert = row.kind === 'insert';
    const id = insert ? (row.reserved ?? nextId(host, store, d)) : row.id!;
    const changedGrant = d.name === 'FieldPermissions' && !insert ? store.records.get(id) : undefined;
    if (changedGrant) noteFieldGrantChange(host.run, changedGrant, row.kind === 'delete' ? undefined : sobject(row.incoming!));
    if (row.kind === 'delete') remove(host, store, id);
    else if (row.kind === 'undelete') store.records.undelete(id);
    else {
      const before = d.trackedFields && !insert ? store.records.get(id)?.fields : undefined;
      const fields = savedFields({ host, store, describe: d, set: ownFields(row.record), insert, id, now: at.now, makeId: (x) => nextId(host, store, x) }, withoutRollups(d, sobject(row.incoming!).fields));
      if (insert) store.records.insert(d, fields, { id, now: at.now });
      else store.records.update(id, (held) => replaceFields(held, fields), { now: at.now });
      if (d.trackedFields) holdHistory(host, store, d, id, before, at.now);
    }
    row.savedAs = id;
    if (row.kind !== 'delete') at.sameCall.add(id);
  }
};
