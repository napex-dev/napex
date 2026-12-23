// Workflow rules, the tasks a rule makes: a Task row for the record, due the task's offset in days from today, saved through the platform layer's plan for it (case workflow/014).

import { MS_PER_DAY, NotImplementedError, dateValue, findField, string, temporalOf, boolean, type NativeContext, type SObjectDescribe, type Value, type WorkflowTask } from '@napex/plugin-api';
import { offsetAt } from '../../date-zones.ts';
import type { CreatedFields } from '../created.ts';
import type { StoredFields } from '../stored-row.ts';
import type { Attempt } from '../types.ts';

const unrecorded = (ctx: NativeContext, what: string): never => {
  throw new NotImplementedError(`workflow rules: ${what}`, ctx.loc);
};

/** Today as a day number, in the running user's time zone: what a task's due date is counted from. */
function today(at: Attempt): number {
  const now = temporalOf(at.now)!.key;
  return Math.floor((now + offsetAt(at.ctx.user().timeZone, now)) / MS_PER_DAY);
}

/** The Task row a task action makes for a record: subject, description, status, priority, due date, the record as WhatId, its owner as the task's, and a reminder (case workflow/014). */
function taskFields(at: Attempt, task: WorkflowTask, record: StoredFields): CreatedFields {
  const { ctx } = at;
  const d: SObjectDescribe | undefined = ctx.sobject('Task');
  if (!d) return unrecorded(ctx, `${task.name}, as the schema has no Task`);
  if (task.assignedToType !== 'owner') unrecorded(ctx, `${task.name}, assigned to ${task.assignedToType}`);
  if (task.offsetFromField) unrecorded(ctx, `${task.name}, due from the field ${task.offsetFromField}`);
  const owner = record.get('ownerid')?.value ?? null;
  const id = record.get('id')?.value ?? null;
  const values: [string, Value][] = [
    ['Subject', task.subject ? string(task.subject) : null],
    ['Description', task.description ? string(task.description) : null],
    ['Status', task.status ? string(task.status) : null],
    ['Priority', task.priority ? string(task.priority) : null],
    ['ActivityDate', dateValue(today(at) + (task.dueDateOffset ?? 0))],
    ['WhatId', id],
    ['OwnerId', owner],
    ['IsReminderSet', boolean(true)],
  ];
  const fields: CreatedFields = new Map();
  for (const [name, value] of values) {
    const field = findField(d, name);
    if (field && value !== null) fields.set(name.toLowerCase(), { name: field.name, value });
  }
  return fields;
}

/** Makes the tasks the rules that fired asked for, one Task per task action and record. A refusal of a Task is the record's error. */
export function makeTasks(at: Attempt, requests: { index: number; savedAs: string; tasks: WorkflowTask[] }[]): void {
  for (const { index, savedAs, tasks } of requests) {
    const record = at.store.records.get(savedAs)!.fields;
    const results = at.saveCreated('workflow task', 'Task', 'insert', tasks.map((t) => taskFields(at, t, record)));
    const refused = results.find((r) => r.errors.length);
    if (refused) at.errors.set(index, refused.errors);
  }
}
