// The async jobs a live org's transactions queued: each run in a transaction of its own, with the callout mock of what queued it.

import type { CarriedStates, QueuedJob, Transaction } from '@napex/runtime';
import { unrunEvents } from '@napex/stdlib';
import type { Report } from './live-outcome.ts';
import type { JobReport } from './live-org.ts';

/** The most jobs one `runJobs` runs: a chain that queues itself leaves the rest waiting. */
export const JOBS_AT_ONCE = 100;

export interface JobHost {
  report: Report;
  warn(message: string): void;
  /** What is committed now. */
  states(): CarriedStates | undefined;
  adopt(tx: Transaction): void;
  answerCallouts(tx: Transaction, mock: string | undefined): void;
  commit(tx: Transaction): void;
}

export interface JobQueue {
  /** The jobs a committed transaction queued, and the mock its callouts were answered by. A job keeps its user itself. */
  add(jobs: readonly QueuedJob[], mock: string | undefined): void;
  drain(): JobReport[];
  readonly length: number;
  /** The name of the job that runs next. */
  readonly first: string | undefined;
  clear(): void;
  /** `listener` is called before each job starts and after the last one ends. */
  onJob(listener: () => void): void;
}

export function jobQueue(host: JobHost): JobQueue {
  let queue: { job: QueuedJob; mock: string | undefined }[] = [];
  let between = () => {};

  const add = (jobs: readonly QueuedJob[], mock: string | undefined) => void queue.push(...jobs.map((job) => ({ job, mock })));

  const runNext = ({ job, mock }: { job: QueuedJob; mock: string | undefined }): JobReport => {
    let fails = false;
    const run = host.report((use) => {
      const started = job.begin(host.states());
      fails = started.failed !== undefined;
      const tx = use(started.transaction);
      host.adopt(tx);
      host.answerCallouts(tx, mock);
      started.run();
      const jobs = tx.takeJobs();
      for (const warning of unrunEvents(tx.ctx)) host.warn(warning);
      host.commit(tx);
      add(jobs, mock);
      return { kind: 'result', value: null };
    });
    if (run.outcome.kind !== 'result' && fails) run.warnings.push(markFailed(job));
    return { name: job.name, ...run };
  };

  /** After a failed job's rollback: a transaction of its own that shows it Failed, so that nothing polls it forever. */
  const markFailed = (job: QueuedJob): string => {
    try {
      const after = job.begin(host.states());
      host.adopt(after.transaction);
      after.failed!();
      host.commit(after.transaction);
      return "the job's AsyncApexJob row is set to Status 'Failed'; what else the org writes on a failed job is not recorded";
    } catch (err) {
      return `the job's AsyncApexJob row could not be set to Failed (${err instanceof Error ? err.message : String(err)})`;
    }
  };

  return {
    add,
    drain() {
      const reports: JobReport[] = [];
      while (queue.length && reports.length < JOBS_AT_ONCE) {
        between();
        reports.push(runNext(queue.shift()!));
        // What is still queued waits: it was not what the host asked to stop.
        if (reports.at(-1)!.outcome.kind === 'stopped') break;
      }
      if (reports.length) between();
      return reports;
    },
    get length() {
      return queue.length;
    },
    get first() {
      return queue[0]?.job.name;
    },
    clear: () => void (queue = []),
    onJob: (listener) => void (between = listener),
  };
}
