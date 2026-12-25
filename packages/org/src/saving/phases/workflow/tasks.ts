// Workflow rules, the tasks a rule makes: a Task row for the record, due the task's offset in days from today, saved through the platform layer's plan for it (case workflow/014).

import type { SaveHost } from '../../save-host.ts';
import { MS_PER_DAY, NotImplementedError, dateValue, findField, string, temporalOf, boolean, type SObjectDescribe, type Value, type WorkflowTask } from '@napex/apex-model';
import { offsetAt } from '@napex/apex-values';
import type { CreatedFields } from '../../order-of-execution/types.ts';
import type { StoredFields } from '../../../records/index.ts';
import type { Attempt } from '../../order-of-execution/types.ts';

const gap = (host: SaveHost, what: string): never => {
  throw new NotImplementedError(`workflow rules: ${what}`, host.loc);
};

function today(at: Attempt): number {
  const now = temporalOf(at.now)!.key;
  return Math.floor((now + offsetAt(at.host.run.host.user().timeZone, now)) / MS_PER_DAY);
}

function taskFields(at: Attempt, task: WorkflowTask, record: StoredFields): CreatedFields {
  const { host } = at;
  const d: SObjectDescribe | undefined = host.sobject('Task');
  if (!d) throw new NotImplementedError(`workflow rules: ${task.name}, as the schema has no Task`, host.loc, 'project-data');
  if (task.assignedToType !== 'owner') gap(host, `${task.name}, assigned to ${task.assignedToType}`);
  if (task.offsetFromField) gap(host, `${task.name}, due from the field ${task.offsetFromField}`);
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

export function makeTasks(at: Attempt, requests: { index: number; savedAs: string; tasks: WorkflowTask[] }[]): void {
  for (const { index, savedAs, tasks } of requests) {
    const record = at.store.records.get(savedAs)!.fields;
    const results = at.saveCreated('workflow task', 'Task', 'insert', tasks.map((t) => taskFields(at, t, record)));
    const refused = results.find((r) => r.errors.length);
    if (refused) at.errors.set(index, refused.errors);
  }
}
