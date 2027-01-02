// The queue of a transaction's async jobs, and when they run: the one place that decides it for every kind of run.

import { ApexException, NotImplementedError, NotSerializableError, type AsyncKind, type RunKind, type Value } from '@napex/apex-model';
import { commitWork, type OrgRun, type Refusal } from '../records/index.ts';
import type { Job, JobHost } from './job-host.ts';

const LABEL: Record<AsyncKind, string> = { future: 'future', queueable: 'Queueable', batch: 'Batchable', scheduled: 'Schedulable' };

const LONGEST_RECORDED_CHAIN = 200;

export function enqueue(host: JobHost, job: Omit<Job, 'seq' | 'loc' | 'link'>): void {
  const state = host.run.jobs;
  const queued: Job = { ...job, seq: state.seq++, loc: host.loc, link: state.link + 1 };
  state.queue.push(queued);
}

const TURN: Record<AsyncKind, number> = { future: 0, queueable: 1, batch: 2, scheduled: 3 };

function nextJob({ jobs }: OrgRun): Job | undefined {
  const turns = jobs.queue.map((job) => TURN[job.kind]);
  return jobs.queue.splice(Math.max(turns.indexOf(Math.min(...turns)), 0), 1)[0] as Job | undefined;
}

export function runQueued(host: JobHost): void {
  const state = host.run.jobs;
  for (let job = nextJob(host.run); job; job = nextJob(host.run)) {
    if (job.link > LONGEST_RECORDED_CHAIN) throw new NotImplementedError(`more than ${LONGEST_RECORDED_CHAIN} jobs that each queue the next in a test`, job.loc);
    const { running: outer, link } = state;
    if (!job.aborted?.(host.run)) commitWork(host.run);
    state.running = job.kind;
    state.link = job.link;
    try {
      host.onOwnStack(job.loc, job.run);
    } finally {
      state.running = outer;
      state.link = link;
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

export const calloutRefusal = (host: JobHost, job: Value, refusal: Refusal): Refusal | null => (host.instanceOf(job, 'Database.AllowsCallouts') ? null : refusal);

const notSerializable = (typeName: string): ApexException => new ApexException('System.SerializationException', `Not Serializable: ${typeName}`);

export function serialized(host: JobHost, job: Value): { copy: Value; refused?: never } | { refused: string; copy?: never } {
  try {
    return { copy: host.copy(job) };
  } catch (err) {
    if (err instanceof NotSerializableError) return { refused: err.typeName };
    throw err;
  }
}

export function serializedCopy(host: JobHost, job: Value): Value {
  const held = serialized(host, job);
  if (held.refused !== undefined) throw notSerializable(held.refused);
  return held.copy;
}

export function failAtStopTest(host: JobHost, refused: string, waiting: (run: OrgRun) => boolean): void {
  enqueue(host, {
    kind: 'scheduled',
    name: 'job',
    aborted: (run) => !waiting(run),
    run: (at) => {
      if (!waiting(at.run)) return;
      if (!at.run.jobs.stopped) throw new NotImplementedError('a scheduled job that cannot be serialized in a test without Test.stopTest', at.loc);
      throw Object.assign(notSerializable(refused), { nullMessage: true });
    },
  });
}
