// Platform layer, family Task and Event: the fields the platform fills and derives on a save, and the refusals it makes when an Event's dates disagree (docs/explanation/design/saves.md).
//
// | Behaviour                                                              | Phase                  | Org setting | Case                         | Documentation                                         |
// | ---------------------------------------------------------------------- | ---------------------- | ----------- | ---------------------------- | ----------------------------------------------------- |
// | Task Status and Priority, Event ShowAs, checkboxes get their defaults  | before triggers        | none        | dml/090                      | object_reference: Task, Event                         |
// | Event ActivityDateTime and DurationInMinutes follow start and end      | before triggers        | none        | dml/101                      | object_reference: Event                               |
// | A Task whose Status or Priority is set to null is refused (REQUIRED_FIELD_MISSING), both in one message | after custom validation | none | dml/090, dml/156 | object_reference: Task                                |
// | Event dates that disagree are refused, with the org's code and message | after custom validation | none       | dml/092                      | object_reference: Event                               |
// | Task IsClosed follows its Status, IsHighPriority follows Priority High | write                  | none        | dml/090, dml/101             | object_reference: Task                                |
// | A Status is matched without case; one with no TaskStatus row is open   | write                  | none        | tests/Tst_TaskStatusUnlisted | none                                                  |
// | An update back to the Status of the insert leaves CompletedDateTime    | write                  | none        | tests/Tst_TaskStatusUnlisted | none                                                  |
// | AccountId follows WhatId, or WhoId when there is no WhatId             | write                  | none        | dml/091, dml/101             | object_reference: Task, Event                         |
// | Event end, duration, ActivityDate and EndDate are kept in step         | write                  | none        | dml/092, dml/101             | object_reference: Event                               |
// | Event ActivityDate and EndDate are dates in the running user's time zone | write                | none        | tests/Tst_EventDatesUserZone | object_reference: Event                               |
// | Delete and undelete of a Task or Event run the standard plan           | every phase            | none        | dml/102                      | object_reference: Task, Event                         |
// | Insert and update of a Task or Event: triggers see the fills, a row a before trigger refuses is not stored, one DML statement, audit fields | every phase | none | order/008 | object_reference: Task, Event |
//
// Documentation pages are under developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_task.htm, sforce_api_objects_event.htm): where to look, never the evidence.

import type { SaveHost } from '../save-host.ts';
import { boolean, dateValue, datetimeValue, findField, integer, MS_PER_DAY, NotImplementedError, nowMs, string, temporalOf, type Value } from '@napex/apex-model';
import { putField, stringField, type StoredFields, runningTimeZone } from '../../records/index.ts';
import { offsetAt } from '@napex/apex-values';
import type { HeldStore } from '../../records/index.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { type DeriveContext, ownFields, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily, type SavePlan } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase, type RowError } from '../order-of-execution/types.ts';

const PROBE = 'order/008-plan-probe-task-and-event.apex';

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 1440;

type Rule = (at: DeriveContext, fields: StoredFields) => RowError | void;

const refuse = (code: string, message: string, field: string): RowError => ({ code, message, fields: [field] });
const missing = (field: string): RowError => refuse('REQUIRED_FIELD_MISSING', `Required fields are missing: [${field}]`, field);
const mismatch = (): RowError => refuse('INVALID_FIELD_FOR_INSERT_UPDATE', 'Duration and EndDateTime must match.', 'DurationInMinutes');
const negative = (message: string, field: string): RowError => refuse('FIELD_INTEGRITY_EXCEPTION', message, field);

const DEFAULTED: Record<string, string[]> = { Task: ['Status', 'Priority'], Event: ['ShowAs'] };

function fillDefaults({ describe, insert }: DeriveContext, fields: StoredFields): void {
  if (!insert) return;
  for (const f of describe.fields) {
    if (f.type === 'boolean' && !fields.has(f.name.toLowerCase())) putField(fields, describe, f.name, boolean(f.defaultValue === true));
  }
  for (const name of DEFAULTED[describe.name]!) {
    const f = findField(describe, name);
    if (f && !fields.has(name.toLowerCase()) && typeof f.defaultValue === 'string') putField(fields, describe, name, string(f.defaultValue));
  }
}

function backAtInsertedStatus(host: SaveHost, fields: StoredFields, status: string | null): boolean {
  const id = stringField(fields, 'Id');
  return id !== null && status !== null && host.run.saves.insertedTaskStatus.get(id) === status.toLowerCase();
}

const keepInsertedStatus: Phase = (at) => {
  for (const row of liveRows(at)) {
    const status = row.savedAs ? stringField(at.store.records.get(row.savedAs)!.fields, 'Status') : null;
    if (status !== null) at.host.run.saves.insertedTaskStatus.set(row.savedAs!, status.toLowerCase());
  }
};

function closedFollowsStatus({ host, store, describe, insert }: DeriveContext, fields: StoredFields): void {
  const status = stringField(fields, 'Status');
  const statuses = host.sobject('TaskStatus');
  const rows = statuses ? store.records.rowsOf(statuses) : [];
  if (status !== null && !rows.length) throw new NotImplementedError('whether a Task is closed in a run without TaskStatus rows', host.loc);
  const closed = rows.some((row) => stringField(row.fields, 'ApiName')?.toLowerCase() === status?.toLowerCase() && row.fields.get('isclosed')?.value?.v === true);
  if (findField(describe, 'CompletedDateTime') && (insert || !backAtInsertedStatus(host, fields, status))) {
    if (!closed) fields.delete('completeddatetime');
    else if (!fields.get('completeddatetime')?.value) putField(fields, describe, 'CompletedDateTime', datetimeValue(nowMs()));
  }
  putField(fields, describe, 'IsClosed', boolean(closed));
  putField(fields, describe, 'IsHighPriority', boolean(stringField(fields, 'Priority') === 'High'));
}

function parentField(store: HeldStore, id: string | null, object: string, name: string): string | null {
  const parent = id ? store.records.get(id) : undefined;
  if (!parent || parent.describe.name !== object) return null;
  const v = parent.fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : null;
}

function accountFromWhatAndWho({ store, describe }: DeriveContext, fields: StoredFields): void {
  const what = stringField(fields, 'WhatId');
  const who = stringField(fields, 'WhoId');
  const account = what
    ? (parentField(store, what, 'Account', 'Id') ?? parentField(store, what, 'Opportunity', 'AccountId'))
    : parentField(store, who, 'Contact', 'AccountId');
  putField(fields, describe, 'AccountId', account === null ? null : string(account));
}

function dayOf({ host }: DeriveContext, ms: number): number {
  return Math.floor((ms + offsetAt(runningTimeZone(host.run, host.loc), ms)) / MS_PER_DAY);
}

function eventBeforeTriggers({ describe, set }: DeriveContext, fields: StoredFields): void {
  const own = (name: string): number | null => {
    const v = set.has(name.toLowerCase()) ? (fields.get(name.toLowerCase())?.value ?? null) : null;
    return v === null ? null : (temporalOf(v)?.key ?? null);
  };
  const [S, E, A] = [own('StartDateTime'), own('EndDateTime'), own('ActivityDateTime')];
  if (fields.get('isalldayevent')?.value?.v === true) return;
  const start = S ?? A;
  if (S !== null && A === null) putField(fields, describe, 'ActivityDateTime', datetimeValue(S));
  const dur = set.has('durationinminutes') ? fields.get('durationinminutes')?.value : null;
  if (!dur && start !== null && E !== null && E >= start && Number.isInteger((E - start) / MS_PER_MINUTE)) putField(fields, describe, 'DurationInMinutes', integer((E - start) / MS_PER_MINUTE));
}

function eventDates(at: DeriveContext, fields: StoredFields): RowError | void {
  const { describe, set, insert, host } = at;
  const touched = ['startdatetime', 'enddatetime', 'durationinminutes', 'activitydatetime', 'activitydate', 'isalldayevent'].some((k) => set.has(k));
  if (!insert && !touched) return;
  const own = (name: string): Value => (set.has(name.toLowerCase()) ? (fields.get(name.toLowerCase())?.value ?? null) : null);
  const ms = (name: string): number | null => {
    const v = own(name);
    return v === null ? null : (temporalOf(v)?.key ?? null);
  };
  const [S, E, A, AD] = [ms('StartDateTime'), ms('EndDateTime'), ms('ActivityDateTime'), ms('ActivityDate')];
  const dv = own('DurationInMinutes');
  const D = dv?.t === 'Integer' ? dv.v : null;
  const allDay = fields.get('isalldayevent')?.value?.v === true;

  if (allDay) {
    if (!insert) throw new NotImplementedError('an update of an all-day Event', host.loc);
    let first: number;
    let last: number;
    if (AD !== null && D !== null && S === null && E === null && A === null && D % MINUTES_PER_DAY === 0 && D > 0) {
      first = AD;
      last = AD + D / MINUTES_PER_DAY - 1;
    } else if (S !== null && E !== null && D === null && AD === null && A === null && E >= S) {
      first = dayOf(at, S);
      last = dayOf(at, E);
      if (first !== Math.floor(S / MS_PER_DAY) || last !== Math.floor(E / MS_PER_DAY)) throw new NotImplementedError('an all-day Event time whose date differs in the user\'s time zone', host.loc);
    } else {
      throw new NotImplementedError('an all-day Event saved with these date fields', host.loc);
    }
    putField(fields, describe, 'StartDateTime', datetimeValue(first * MS_PER_DAY));
    putField(fields, describe, 'EndDateTime', datetimeValue(last * MS_PER_DAY));
    putField(fields, describe, 'DurationInMinutes', integer((last - first + 1) * MINUTES_PER_DAY));
    putField(fields, describe, 'ActivityDateTime', null);
    putField(fields, describe, 'ActivityDate', dateValue(first));
    putField(fields, describe, 'EndDate', dateValue(last));
    return;
  }

  if (insert && D === null && E === null) return missing('DurationInMinutes');
  const start = S ?? A;
  if (start === null) {
    if (insert && D !== null) return missing('ActivityDateTime');
    throw new NotImplementedError('an Event saved with times but no start', host.loc);
  }
  if (S !== null && A !== null && S !== A) return refuse('INVALID_FIELD_FOR_INSERT_UPDATE', 'ActivityDateTime and StartDateTime must match.', 'StartDateTime');
  if (D !== null && D < 0) return negative('Event duration cannot be negative: Duration', 'DurationInMinutes');
  if (E !== null && E < start) return negative('Event duration cannot be negative', 'EndDateTime');
  let end: number;
  let minutes: number;
  if (E !== null) {
    const diff = (E - start) / MS_PER_MINUTE;
    if (!Number.isInteger(diff)) throw new NotImplementedError('an Event whose duration is not whole minutes', host.loc);
    if (D !== null && D !== diff) return mismatch();
    [end, minutes] = [E, diff];
  } else {
    [end, minutes] = [start + D! * MS_PER_MINUTE, D!];
  }
  putField(fields, describe, 'StartDateTime', datetimeValue(start));
  putField(fields, describe, 'EndDateTime', datetimeValue(end));
  putField(fields, describe, 'DurationInMinutes', integer(minutes));
  putField(fields, describe, 'ActivityDateTime', datetimeValue(start));
  putField(fields, describe, 'ActivityDate', dateValue(dayOf(at, start)));
  putField(fields, describe, 'EndDate', dateValue(dayOf(at, end)));
}

interface Behaviour {
  before: Rule[];
  stored: Rule[];
  requiredNotNull: string[];
  touches: string[];
}

const TASK: Behaviour = {
  before: [fillDefaults],
  stored: [closedFollowsStatus, accountFromWhatAndWho],
  requiredNotNull: ['Status', 'Priority'],
  touches: ['Status', 'Priority', 'IsClosed', 'IsHighPriority', 'CompletedDateTime', 'AccountId', 'WhatId', 'WhoId'],
};

const EVENT: Behaviour = {
  before: [fillDefaults, eventBeforeTriggers],
  stored: [accountFromWhatAndWho, eventDates],
  requiredNotNull: [],
  touches: ['ShowAs', 'IsAllDayEvent', 'StartDateTime', 'EndDateTime', 'DurationInMinutes', 'ActivityDateTime', 'ActivityDate', 'EndDate', 'AccountId', 'WhatId', 'WhoId'],
};

const heldBy = (at: Attempt, row: AttemptRow): StoredFields =>
  new Map([...(row.kind === 'insert' ? [] : (at.store.records.get(row.id!)?.fields ?? [])), ...sobject(row.record).fields]);

const deriveContext = (at: Attempt, row: AttemptRow): DeriveContext => ({
  host: at.host,
  store: at.store,
  describe: at.describe,
  insert: row.kind === 'insert',
  set: ownFields(row.record),
});

function planOf({ before, stored, requiredNotNull, touches }: Behaviour): SavePlan {
  const fillBeforeTriggers: Phase = (at) => {
    for (const row of liveRows(at)) {
      const held = heldBy(at, row);
      const filled = new Map(held);
      for (const rule of before) rule(deriveContext(at, row), filled);
      row.filled = new Map([...filled].filter(([k, slot]) => held.get(k) !== slot));
    }
  };
  const refuseRow: Phase = (at) => {
    for (const row of liveRows(at)) {
      const fields = sobject(row.incoming!).fields;
      const derived = deriveContext(at, row);
      const unset = requiredNotNull.filter((name) => derived.set.has(name.toLowerCase()) && !fields.get(name.toLowerCase())?.value);
      if (unset.length) {
        failRow(at, row, [{ code: 'REQUIRED_FIELD_MISSING', message: `Required fields are missing: [${unset.join(', ')}]`, fields: unset }]);
        continue;
      }
      const copy = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
      for (const rule of before) rule(derived, copy);
      for (const rule of stored) {
        const refused = rule(derived, copy);
        if (!refused) continue;
        failRow(at, row, [refused]);
        break;
      }
    }
  };
  const deriveStored: Phase = (at) => {
    for (const row of liveRows(at)) {
      const fields = sobject(row.incoming!).fields;
      const derived = deriveContext(at, row);
      for (const rule of [...before, ...stored]) rule(derived, fields);
    }
  };
  return STANDARD.before('beforeTriggers', fillBeforeTriggers, { touches }).after('customValidation', refuseRow, { touches }).before('write', deriveStored, { touches }).pinnedBy(PROBE);
}

export const taskPlan = planOf(TASK);
const taskInsertPlan = taskPlan.after('write', keepInsertedStatus, { touches: ['Status'] });
const eventPlan = planOf(EVENT);

const plain = { plain: 'dml/102' };

export const activities: PlatformFamily = {
  family: 'Task and Event',
  objects: [
    { object: 'Task', plans: { insert: taskInsertPlan, update: taskPlan, delete: plain, undelete: plain } },
    { object: 'Event', plans: { insert: eventPlan, update: eventPlan, delete: plain, undelete: plain } },
  ],
};
