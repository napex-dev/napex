// Platform layer, family Holiday: the time and the recurrence the org settles on a save, its refusals, and the delete of one that business hours use (docs/explanation/design/saves.md).
//
// | Behaviour                                                                             | Phase                  | Org setting | Case      | Documentation             |
// | ------------------------------------------------------------------------------------- | ---------------------- | ----------- | --------- | ------------------------- |
// | IsAllDay is true unless a new Holiday says otherwise, and an all-day one has no minutes | before customValidation | none      | dates/130 | object_reference: Holiday |
// | Minutes that are missing, out of range or end before they start are refused           | before customValidation | none       | dates/130, dates/131 | object_reference: Holiday |
// | ActivityDate and RecurrenceStartDate are the first day of the pattern from the start  | before customValidation | none       | dates/130, dates/131 | object_reference: Holiday |
// | A recurrence with no day before its end is refused                                    | before customValidation | none       | dates/130 | object_reference: Holiday |
// | A Holiday that stops recurring loses its recurrence                                   | before customValidation | none       | dates/131 | none                      |
// | A delete of a Holiday that business hours use is refused                              | after systemValidation | none        | dates/127 | none                      |
// | A Holiday refused for its time also misses the fields the org reckons from it        | before customValidation | none       | order/060, dates/135 | none                      |
// | A deleted Holiday is gone: no recycle bin, and a second delete finds no such Id       | after write            | none        | order/060 | none                      |

import { boolean, dateValue, NotImplementedError, temporalOf, type Value } from '@napex/apex-model';
import { firstOccurrence, hoursClosedBy, putField, recurrenceOf, startWithTime, type Recurrence, type StoredFields } from '../../records/index.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase, type RowError } from '../order-of-execution/types.ts';

const PROBE = 'order/060-plan-probe-holidays.apex';

const RECURRENCE_FIELDS = ['RecurrenceType', 'RecurrenceStartDate', 'RecurrenceEndDateOnly', 'RecurrenceInterval', 'RecurrenceDayOfWeekMask', 'RecurrenceDayOfMonth', 'RecurrenceInstance', 'RecurrenceMonthOfYear'];
const touches = ['IsAllDay', 'StartTimeInMinutes', 'EndTimeInMinutes', 'ActivityDate', 'IsRecurrence', ...RECURRENCE_FIELDS];

const MINUTES_PER_DAY = 1440;

type Part = 'interval' | 'weekdays' | 'dayOfMonth' | 'instance' | 'month';
const PARTS: readonly Part[] = ['interval', 'weekdays', 'dayOfMonth', 'instance', 'month'];
const PARTS_OF: Record<Recurrence['type'], readonly Part[]> = {
  RecursDaily: ['interval'],
  RecursEveryWeekday: ['weekdays'],
  RecursWeekly: ['interval', 'weekdays'],
  RecursMonthly: ['interval', 'dayOfMonth'],
  RecursMonthlyNth: ['interval', 'weekdays', 'instance'],
  RecursYearly: ['dayOfMonth', 'month'],
  RecursYearlyNth: ['weekdays', 'instance', 'month'],
};

const refuse = (code: string, message: string, field: string): RowError => ({ code, message, fields: [field] });
const missing = (field: string): RowError => refuse('REQUIRED_FIELD_MISSING', `Required fields are missing: [${field}]`, field);

const valueOf = (fields: StoredFields, name: string): Value => fields.get(name.toLowerCase())?.value ?? null;
const minutesOf = (fields: StoredFields, name: string): number | null => {
  const value = valueOf(fields, name);
  return value?.t === 'Integer' ? value.v : null;
};
const isTrue = (fields: StoredFields, name: string): boolean => valueOf(fields, name)?.v === true;

function unsettled(at: Attempt, row: AttemptRow, fields: StoredFields): RowError[] {
  const recurs = isTrue(fields, 'IsRecurrence');
  if (row.kind === 'insert') return [missing('DurationInMinutes'), ...(recurs ? [missing('RecurrenceStartDateTime')] : [])];
  return recurs || !isTrue(row.prior!.fields, 'IsAllDay') ? [] : [missing('ActivityDateTime')];
}

function settleTime(at: Attempt, row: AttemptRow, fields: StoredFields): RowError[] {
  if (row.kind === 'insert' && !sobject(row.record).fields.has('isallday')) putField(fields, at.describe, 'IsAllDay', boolean(true));
  if (isTrue(fields, 'IsAllDay')) {
    putField(fields, at.describe, 'StartTimeInMinutes', null);
    putField(fields, at.describe, 'EndTimeInMinutes', null);
    return [];
  }
  const [start, end] = [minutesOf(fields, 'StartTimeInMinutes'), minutesOf(fields, 'EndTimeInMinutes')];
  if (start === null || end === null) return [...(start === null ? [missing('StartTimeInMinutes')] : []), ...(end === null ? [missing('EndTimeInMinutes')] : []), ...unsettled(at, row, fields)];
  if (start < 0 || end < 0 || start >= MINUTES_PER_DAY) throw new NotImplementedError('a Holiday whose time in minutes lies outside the day', at.host.loc);
  if (end >= MINUTES_PER_DAY) return [refuse('NUMBER_OUTSIDE_VALID_RANGE', 'The holiday end time must be between 0 and 1440 minute (24 hour)', 'EndTimeInMinutes'), ...unsettled(at, row, fields)];
  if (end <= start) return [refuse('FIELD_INTEGRITY_EXCEPTION', 'The holiday end time must occur after the start time: End Time In Minutes From Midnight', 'EndTimeInMinutes'), ...unsettled(at, row, fields)];
  return [];
}

function startOf(at: Attempt, fields: StoredFields): number {
  const start = temporalOf(valueOf(fields, 'RecurrenceStartDate'));
  if (!start) throw new NotImplementedError('a recurring Holiday without a RecurrenceStartDate', at.host.loc);
  return Math.floor(start.key);
}

function settleDays(at: Attempt, fields: StoredFields): RowError | undefined {
  if (!isTrue(fields, 'IsRecurrence')) {
    if (!valueOf(fields, 'ActivityDate')) throw new NotImplementedError('a Holiday saved without an ActivityDate', at.host.loc);
    for (const name of RECURRENCE_FIELDS) putField(fields, at.describe, name, null);
    return undefined;
  }
  const recurrence = recurrenceOf(fields, startOf(at, fields), at.host.loc);
  const wrong = PARTS.filter((part) => (recurrence[part] !== null) !== PARTS_OF[recurrence.type].includes(part));
  if (recurrence.type === 'RecursDaily' && wrong.length === 1 && wrong[0] === 'weekdays') {
    return refuse('INVALID_FIELD_FOR_INSERT_UPDATE', 'Day of week must be blank for type Recurs Daily.', 'RecurrenceDayOfWeekMask');
  }
  if (wrong.length || (recurrence.interval ?? 1) < 1 || recurrence.weekdays === 0) throw new NotImplementedError(`a ${recurrence.type} Holiday whose recurrence fields do not fit its type`, at.host.loc);
  const first = firstOccurrence(recurrence);
  if (first === undefined) return refuse('FIELD_INTEGRITY_EXCEPTION', 'The recurring holiday has no occurrence.: Recurrence End', 'RecurrenceEndDateOnly');
  putField(fields, at.describe, 'ActivityDate', dateValue(first));
  putField(fields, at.describe, 'RecurrenceStartDate', dateValue(startWithTime(first, minutesOf(fields, 'StartTimeInMinutes') ?? 0)));
  return undefined;
}

const settle: Phase = (at) => {
  for (const row of liveRows(at)) {
    const { fields } = sobject(row.incoming!);
    const late = settleTime(at, row, fields);
    const untimed = late.length && row.kind === 'insert' && !isTrue(fields, 'IsRecurrence') && !valueOf(fields, 'ActivityDate') ? [missing('ActivityDate'), ...late] : late;
    const undated = untimed.length ? undefined : settleDays(at, fields);
    const refused = undated ? [undated] : untimed;
    if (refused.length) failRow(at, row, refused);
  }
};

const refuseLinked: Phase = (at) => {
  for (const row of at.rows) {
    const held = at.refused.has(row.index) || !row.id ? undefined : at.store.records.get(row.id);
    if (row.id && !at.store.records.get(row.id)) at.errors.set(row.index, [{ code: 'INVALID_CROSS_REFERENCE_KEY', message: 'id does not exist', fields: [] }]);
    if (!held || held.deleted || !hoursClosedBy(at.host.run, held, at.host.loc).length) continue;
    const page = `<A href=/${held.id.slice(0, 15)}>holiday detail page</A>`;
    const message = `The holiday you are attempting to delete is in use by business hours. To delete the holiday, you must first remove it from all business hours through the ${page}.: \n`;
    at.errors.set(row.index, [{ code: 'DELETE_FAILED', message, fields: [] }]);
    at.refused.add(row.index);
  }
};

const erase: Phase = (at) => {
  for (const row of liveRows(at)) at.store.records.purge(row.id!);
};

const settled = STANDARD.before('customValidation', settle, { touches }).pinnedBy(PROBE);

export const holidays: PlatformFamily = {
  family: 'Holiday',
  objects: [{ object: 'Holiday', plans: { insert: settled, update: settled, delete: STANDARD.after('systemValidation', refuseLinked, { touches: [] }).after('write', erase, { touches: [] }).pinnedBy(PROBE) } }],
};
