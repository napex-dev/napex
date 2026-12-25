// System.schedule: the job's rows, and in a test its run at Test.stopTest.

import { ApexException, string, type Value } from '@napex/apex-model';
import { countAsyncCall, rowsNamed, type OrgRun } from '../records/index.ts';
import { abortScheduled } from './abort-job.ts';
import { checkCron } from './cron-expression.ts';
import type { JobHost } from './job-host.ts';
import { cronRecord, jobRecord } from './job-rows.ts';
import { enqueue, inJob } from './queue.ts';

const nameScheduled = (run: OrgRun, name: string): boolean =>
  rowsNamed(run, 'CronJobDetail').some((r) => (r.fields.get('name')?.value as { v: string } | null | undefined)?.v.toLowerCase() === name.toLowerCase());

export function schedule(host: JobHost, name: string, cron: string, job: Value): Value {
  const { run } = host;
  checkCron(cron, host.loc);
  if (nameScheduled(run, name)) throw new ApexException('System.AsyncException', `The Apex job named "${name}" is already scheduled for execution.`);
  const id = string(run.store.records.mint('08e'));
  cronRecord(run, host.loc, id, name, cron);
  jobRecord(run, string(run.store.records.mint('707')), job, 'ScheduledApex', undefined, (id as { v: string }).v);
  run.jobs.scheduledNames.push(name);
  countAsyncCall(run, false, host.loc);
  if (!run.host.runningLive()) enqueueScheduled(host, job, id, name, run.jobs.droppedNames.has(name));
  return id;
}

function enqueueScheduled(host: JobHost, job: Value, id: Value, name: string, neverRuns: boolean): void {
  const { type } = (job as { v: { type: { name: string } } }).v;
  if (type.name.includes('.')) return;
  const copy = host.copy(job);
  enqueue(host, {
    kind: 'scheduled',
    name: 'job',
    run: (at) => {
      if (!nameScheduled(at.run, name)) return;
      if (neverRuns) return abortScheduled(at.run, (id as { v: string }).v);
      const { seq } = at.run.jobs;
      inJob(at.run, () => at.call(copy, 'execute', [at.newObject('SchedulableContext', { id })]), 'scheduled');
      at.run.jobs.queue = at.run.jobs.queue.filter((queued) => queued.seq < seq);
    },
  });
}
