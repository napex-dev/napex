// The queue of a transaction's async jobs, and when they run: the one place that decides it for every kind of run.

import type { AsyncKind, RunKind, Value } from '@napex/apex-model';
import { inJobCallouts, inJobLimits, type OrgRun, type Refusal } from '../records/index.ts';
import type { Job, JobHost } from './job-host.ts';

const LABEL: Record<AsyncKind, string> = { future: 'future', queueable: 'Queueable', batch: 'Batchable', scheduled: 'Schedulable' };

export function enqueue(host: JobHost, job: Omit<Job, 'seq' | 'loc'>): void {
  const state = host.run.jobs;
  const queued: Job = { ...job, seq: state.seq++, loc: host.loc };
  state.queue.push(queued);
}

const TURN: Record<AsyncKind, number> = { future: 0, queueable: 0, batch: 1, scheduled: 2 };

function nextJob({ jobs }: OrgRun): Job | undefined {
  const turns = jobs.queue.map((j) => TURN[j.kind]);
  return jobs.queue.splice(Math.max(turns.indexOf(Math.min(...turns)), 0), 1)[0] as Job | undefined;
}

export function runQueued(host: JobHost): void {
  const state = host.run.jobs;
  for (let job = nextJob(host.run); job; job = nextJob(host.run)) {
    const outer = state.running;
    state.running = job.kind;
    try {
      host.onOwnStack(job.loc, job.run);
    } finally {
      state.running = outer;
    }
  }
}

export function jobsAtEnd(host: JobHost, run: RunKind): Job[] {
  if (run === 'test') {
    runQueued(host);
    return [];
  }
  return (host.run.jobs.queue.splice(0) as Job[]).map((job) => ({
    ...job,
    name: `${job.name} (${LABEL[job.kind]})`,
    run(at) {
      at.run.jobs.running = job.kind;
      job.run(at);
    },
  }));
}

export const inJob = <T>(run: OrgRun, work: () => T, refusal: Refusal | null = null): T => inJobLimits(run, () => inJobCallouts(run, work, refusal), refusal === 'scheduled');

export const calloutRefusal = (host: JobHost, job: Value, refusal: Refusal): Refusal | null => (host.instanceOf(job, 'Database.AllowsCallouts') ? null : refusal);
