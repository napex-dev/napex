// Platform layer, family Task and Event: the fields the platform fills and derives on a save, and the refusals it makes when an Event's dates disagree (docs/explanation/design/saves.md).
//
// | Behaviour                                                              | Phase                  | Org setting | Case                         | Documentation                                         |
// | ---------------------------------------------------------------------- | ---------------------- | ----------- | ---------------------------- | ----------------------------------------------------- |
// | Task Status and Priority, Event ShowAs, checkboxes get their defaults  | before triggers        | none        | dml/090                      | object_reference: Task, Event                         |
// | Event ActivityDateTime and DurationInMinutes follow start and end      | before triggers        | none        | dml/101                      | object_reference: Event                               |
// | A Task whose Status or Priority is set to null is refused (REQUIRED_FIELD_MISSING), both in one message | after custom validation | none | dml/090, dml/156 | object_reference: Task                                |
// | Event dates that disagree are refused, with the org's code and message | after custom validation | none       | dml/092                      | object_reference: Event                               |
// | Task IsClosed follows its Status, IsHighPriority follows Priority High | write                  | none        | dml/090, dml/101             | object_reference: Task                                |
// | AccountId follows WhatId, or WhoId when there is no WhatId             | write                  | none        | dml/091, dml/101             | object_reference: Task, Event                         |
// | Event end, duration, ActivityDate and EndDate are kept in step         | write                  | none        | dml/092, dml/101             | object_reference: Event                               |
// | Event ActivityDate and EndDate are dates in the running user's time zone | write                | none        | tests/Tst_EventDatesUserZone | object_reference: Event                               |
// | Delete and undelete of a Task or Event run the standard plan           | every phase            | none        | dml/102                      | object_reference: Task, Event                         |
// | Insert and update of a Task or Event: triggers see the fills, a row a before trigger refuses is not stored, one DML statement, audit fields | every phase | none | order/008 | object_reference: Task, Event |
//
// Documentation pages are under developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_task.htm, sforce_api_objects_event.htm): where to look, never the evidence.

import { boolean, dateValue, datetimeValue, findField, integer, MS_PER_DAY, NotImplementedError, nowMs, string, temporalOf, type Value } from '@napex/plugin-api';
import { putField, stringField as text, type DeriveContext, type StoredFields } from '../order-of-execution/stored-row.ts';
import { offsetAt } from '../dates.ts';
import type { OrgStore } from '../org-store.ts';
import { runningTimeZone } from '../userinfo.ts';
import { failRow } from '../order-of-execution/custom-validation.ts';
import { ownFields, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily, type SavePlan } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase, type RowError } from '../order-of-execution/types.ts';

/** The plan probe that pinned the Task and Event plans. */
const PROBE = 'order/008-plan-probe-task-and-event.apex';

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_DAY = 1440;

/** A rule reads and writes the row's stored values, or returns the error the org refuses the save with. Rules run in list order. */
type Rule = (at: DeriveContext, fields: StoredFields) => RowError | void;

const refuse = (code: string, message: string, field: string): RowError => ({ code, message, fields: [field] });
const missing = (field: string): RowError => refuse('REQUIRED_FIELD_MISSING', `Required fields are missing: [${field}]`, field);
const mismatch = (): RowError => refuse('INVALID_FIELD_FOR_INSERT_UPDATE', 'Duration and EndDateTime must match.', 'DurationInMinutes');
const negative = (message: string, field: string): RowError => refuse('FIELD_INTEGRITY_EXCEPTION', message, field);

/** On insert, a checkbox left unset gets its default and a picklist left unset gets the describe's default (case dml/090). One set to null stays null: the save is refused, see requiredNotNull. */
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

/**
 * Task.IsClosed is the closed flag of the TaskStatus row named by Status, on insert and on every update (case dml/090);
 * IsHighPriority is Priority High. A status with no row counts as open: the org's answer is not recorded.
 */
function closedFollowsStatus({ ctx, store, describe }: DeriveContext, fields: StoredFields): void {
  const status = text(fields, 'Status');
  let closed = false;
  const statuses = ctx.sobject('TaskStatus');
  for (const row of statuses ? store.records.rowsOf(statuses) : []) {
    if (row.fields.get('apiname')?.value?.v === status) closed = row.fields.get('isclosed')?.value?.v === true;
  }
  // Keep the original completion time across edits to an already closed task.
  if (findField(describe, 'CompletedDateTime')) {
    if (!closed) fields.delete('completeddatetime');
    else if (!fields.get('completeddatetime')?.value) putField(fields, describe, 'CompletedDateTime', datetimeValue(nowMs()));
  }
  putField(fields, describe, 'IsClosed', boolean(closed));
  putField(fields, describe, 'IsHighPriority', boolean(text(fields, 'Priority') === 'High'));
}

/** The stored value of a lookup on a stored record, or null. */
function parentField(store: OrgStore, id: string | null, object: string, name: string): string | null {
  const parent = id ? store.records.get(id) : undefined;
  if (!parent || parent.describe.name !== object) return null;
  const v = parent.fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : null;
}

/**
 * AccountId (case dml/091): WhatId's Account, or its Opportunity's Account, else null (a custom object has none). With
 * no WhatId it is WhoId's Contact's Account. Recomputed on every save, so changing WhatId changes it.
 */
function accountFromWhatAndWho({ store, describe }: DeriveContext, fields: StoredFields): void {
  const what = text(fields, 'WhatId');
  const who = text(fields, 'WhoId');
  const account = what
    ? (parentField(store, what, 'Account', 'Id') ?? parentField(store, what, 'Opportunity', 'AccountId'))
    : parentField(store, who, 'Contact', 'AccountId');
  putField(fields, describe, 'AccountId', account === null ? null : string(account));
}

/** The day number of an instant in the running user's time zone: ActivityDate and EndDate are dates there (case tests/Tst_EventDatesUserZone). */
function dayOf({ ctx }: DeriveContext, ms: number): number {
  return Math.floor((ms + offsetAt(runningTimeZone(ctx), ms)) / MS_PER_DAY);
}

/**
 * What an Event holds when its before triggers run (case dml/101): ActivityDateTime follows the start, and the duration
 * follows start and end. The end, ActivityDate and EndDate come later, see eventDates. Never refuses: eventDates does.
 */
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

/**
 * Start, end, duration, ActivityDateTime, ActivityDate and EndDate of an Event follow what the row sets (case dml/092).
 * Only the fields the row sets count: the stored end is stale when a save changes the start or the duration.
 */
function eventDates(at: DeriveContext, fields: StoredFields): RowError | void {
  const { describe, set, insert, ctx } = at;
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
    if (!insert) throw new NotImplementedError('an update of an all-day Event', ctx.loc);
    let first: number;
    let last: number;
    if (AD !== null && D !== null && S === null && E === null && A === null && D % MINUTES_PER_DAY === 0 && D > 0) {
      // ActivityDate is a day number here (a Date's key).
      first = AD;
      last = AD + D / MINUTES_PER_DAY - 1;
    } else if (S !== null && E !== null && D === null && AD === null && A === null && E >= S) {
      first = dayOf(at, S);
      last = dayOf(at, E);
      // Recorded only with the day the same in GMT and in the user's zone.
      if (first !== Math.floor(S / MS_PER_DAY) || last !== Math.floor(E / MS_PER_DAY)) throw new NotImplementedError('an all-day Event time whose date differs in the user\'s time zone', ctx.loc);
    } else {
      throw new NotImplementedError('an all-day Event saved with these date fields', ctx.loc);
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
    throw new NotImplementedError('an Event saved with times but no start', ctx.loc);
  }
  if (S !== null && A !== null && S !== A) return refuse('INVALID_FIELD_FOR_INSERT_UPDATE', 'ActivityDateTime and StartDateTime must match.', 'StartDateTime');
  if (D !== null && D < 0) return negative('Event duration cannot be negative: Duration', 'DurationInMinutes');
  if (E !== null && E < start) return negative('Event duration cannot be negative', 'EndDateTime');
  let end: number;
  let minutes: number;
  if (E !== null) {
    const diff = (E - start) / MS_PER_MINUTE;
    if (!Number.isInteger(diff)) throw new NotImplementedError('an Event whose duration is not whole minutes', ctx.loc);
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

/** What one object of the family does: the rules before its before triggers, the rules as the row is stored, and the fields set to null on purpose that the org refuses. */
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

/** What a row holds before its before triggers run, as they see it: the row's stored fields, then what it sets. Insert and update only. */
const heldBy = (at: Attempt, row: AttemptRow): StoredFields =>
  new Map([...(row.kind === 'insert' ? [] : (at.store.records.get(row.id!)?.fields ?? [])), ...sobject(row.record).fields]);

const deriveContext = (at: Attempt, row: AttemptRow): DeriveContext => ({
  ctx: at.ctx,
  store: at.store,
  describe: at.describe,
  insert: row.kind === 'insert',
  set: ownFields(row.record),
});

/** The plan of one object: the fills before the before triggers, the refusals after custom validation, and the derived fields as the row is stored. */
function planOf({ before, stored, requiredNotNull, touches }: Behaviour): SavePlan {
  // The before triggers see the fills: the phase leaves them on the row, the before triggers phase puts them on the trigger copy (case dml/101).
  const fillBeforeTriggers: Phase = (at) => {
    for (const row of liveRows(at)) {
      const held = heldBy(at, row);
      const filled = new Map(held);
      for (const rule of before) rule(deriveContext(at, row), filled);
      row.filled = new Map([...filled].filter(([k, slot]) => held.get(k) !== slot));
    }
  };
  // Found on a copy of the row, so nothing is stored: a row the org refuses is refused here, after the validation rules and the required fields.
  const refuseRow: Phase = (at) => {
    for (const row of liveRows(at)) {
      const fields = sobject(row.incoming!).fields;
      const ctx = deriveContext(at, row);
      const unset = requiredNotNull.filter((name) => ctx.set.has(name.toLowerCase()) && !fields.get(name.toLowerCase())?.value);
      if (unset.length) {
        failRow(at, row, [{ code: 'REQUIRED_FIELD_MISSING', message: `Required fields are missing: [${unset.join(', ')}]`, fields: unset }]);
        continue;
      }
      const copy = new Map([...fields].map(([k, slot]) => [k, { ...slot }]));
      for (const rule of before) rule(ctx, copy);
      for (const rule of stored) {
        const refused = rule(ctx, copy);
        if (!refused) continue;
        failRow(at, row, [refused]);
        break;
      }
    }
  };
  // The row is stored with its derived fields: the stored fields of the trigger copy are what the write stores.
  const deriveStored: Phase = (at) => {
    for (const row of liveRows(at)) {
      const fields = sobject(row.incoming!).fields;
      const ctx = deriveContext(at, row);
      for (const rule of [...before, ...stored]) rule(ctx, fields);
    }
  };
  return STANDARD.before('beforeTriggers', fillBeforeTriggers, { touches }).after('customValidation', refuseRow, { touches }).before('write', deriveStored, { touches }).pinnedBy(PROBE);
}

/** The plan of a Task: the email family builds the plan of the Task copy of an EmailMessage on it. */
export const taskPlan = planOf(TASK);
const eventPlan = planOf(EVENT);

/** Delete and undelete of a Task or Event: a recording shows the platform does nothing special for them (case dml/102). */
const plain = { plain: 'dml/102' };

/** The Task and Event plans, one per line. */
export const activities: PlatformFamily = {
  family: 'Task and Event',
  objects: [
    { object: 'Task', plans: { insert: taskPlan, update: taskPlan, delete: plain, undelete: plain } },
    { object: 'Event', plans: { insert: eventPlan, update: eventPlan, delete: plain, undelete: plain } },
  ],
};
