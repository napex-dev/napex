// System.schedule and System.scheduleBatch: the job's rows, and in a test what they become at Test.stopTest (cases async/008, async/009, tests/Tst_ScheduleBatch).

import { ApexException, shortId, string, uncatchableException, type Value } from '@napex/apex-model';
import { countAsyncCall, inLimitContext, markDml, rowsNamed, type OrgRun } from '../records/index.ts';
import { abortScheduled } from './abort-job.ts';
import { executeBatch } from './batch/batch.ts';
import { checkCron } from './cron-expression.ts';
import type { JobHost } from './job-host.ts';
import { cronRecord, delayedCronRecord, jobRecord, type JobRow } from './job-rows.ts';
import { enqueue, failAtStopTest, serialized } from './queue.ts';

const nameScheduled = (run: OrgRun, name: string): boolean =>
  rowsNamed(run, 'CronJobDetail').some((r) => (r.fields.get('name')?.value as { v: string } | null | undefined)?.v === name);

function refuseTakenName(run: OrgRun, name: string): void {
  if (nameScheduled(run, name)) throw new ApexException('System.AsyncException', `The Apex job named "${name}" is already scheduled for execution.`);
}

export function schedule(host: JobHost, name: string, cron: string, job: Value): Value {
  const { run } = host;
  checkCron(cron, host.loc);
  refuseTakenName(run, name);
  const id = string(run.store.records.mint('08e'));
  cronRecord(run, host.loc, id, name, cron);
  const row = jobRecord(run, string(run.store.records.mint('707')), job, 'ScheduledApex', undefined, (id as { v: string }).v);
  run.jobs.scheduledNames.push(name);
  countAsyncCall(run, false, host.loc);
  markDml(run);
  if (!run.host.runningLive()) enqueueScheduled(host, job, id, name, run.jobs.droppedNames.has(name), row);
  return string(shortId((id as { v: string }).v));
}

function invalid(message: string): ApexException {
  return new ApexException('System.InvalidParameterValueException', message);
}

function refuseEmptyName(name: string): void {
  if (!name.trim()) throw uncatchableException('System.UnexpectedException', 'Job name cannot be empty.');
}

export function scheduleBatch(host: JobHost, job: Value, name: string | null, minutes: number | null, size: number | null): Value {
  const { run } = host;
  if (size === null) throw invalid('scopeSize must not be null');
  if (size < 1) throw invalid('scopeSize must be greater than or equal to one');
  if (job === null) throw new ApexException('System.NullPointerException', "Argument 'batchable' cannot be null");
  if (name === null) throw invalid('jobName must not be null');
  if (minutes === null) throw invalid('minutesFromNow must not be null');
  if (minutes < 0) throw invalid('minutesFromNow must be non-negative');
  refuseEmptyName(name);
  refuseTakenName(run, name);
  const id = string(run.store.records.mint('08e'));
  delayedCronRecord(run, id, name, minutes);
  run.jobs.scheduledNames.push(name);
  countAsyncCall(run, false, host.loc);
  markDml(run);
  const key = (id as { v: string }).v;
  if (host.runningTest) enqueueScheduledBatch(host, job, key, run.jobs.droppedNames.has(name));
  else if (minutes === 0) enqueueDueBatch(host, job, key, size);
  return string(shortId(key));
}

const stillScheduled = (run: OrgRun, triggerId: string): boolean => {
  const trigger = run.store.records.get(triggerId);
  return !!trigger && !trigger.deleted;
};

function enqueueScheduledBatch(host: JobHost, job: Value, triggerId: string, neverRuns: boolean): void {
  const held = serialized(host, job);
  if (held.refused !== undefined) return failAtStopTest(host, held.refused, (run) => stillScheduled(run, triggerId));
  enqueue(host, {
    kind: 'scheduled',
    name: 'job',
    aborted: (at) => !stillScheduled(at, triggerId),
    run: (at) => {
      if (!stillScheduled(at.run, triggerId)) return;
      if (neverRuns) return abortScheduled(at.run, triggerId);
      jobRecord(at.run, string(at.run.store.records.mint('707')), held.copy, 'BatchApex');
    },
  });
}

function enqueueDueBatch(host: JobHost, job: Value, triggerId: string, size: number): void {
  const held = serialized(host, job);
  enqueue(host, {
    kind: 'scheduled',
    name: 'job',
    run: (at) => {
      if (!stillScheduled(at.run, triggerId)) return;
      abortScheduled(at.run, triggerId);
      if (held.refused === undefined) executeBatch(at, held.copy, size);
    },
  });
}

function enqueueScheduled(host: JobHost, job: Value, id: Value, name: string, neverRuns: boolean, row: JobRow): void {
  const { type } = (job as { v: { type: { name: string } } }).v;
  const aborted = (run: OrgRun) => !nameScheduled(run, name);
  if (type.name.includes('.')) return enqueue(host, { kind: 'scheduled', name: 'job', aborted, run: () => {} });
  const held = serialized(host, job);
  if (held.refused !== undefined) {
    if (!host.runningTest) return;
    row(host.run, { status: 'Failed' });
    return failAtStopTest(host, held.refused, (run) => nameScheduled(run, name));
  }
  enqueue(host, {
    kind: 'scheduled',
    name: 'job',
    aborted,
    run: (at) => {
      if (aborted(at.run)) return;
      if (neverRuns) return abortScheduled(at.run, (id as { v: string }).v);
      const { seq } = at.run.jobs;
      inLimitContext(at.run, 'scheduled', () => at.call(held.copy, 'execute', [at.newObject('SchedulableContext', { id })]));
      at.run.jobs.queue = at.run.jobs.queue.filter((queued) => queued.seq < seq);
    },
  });
}
