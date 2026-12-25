// The host side of the org's worker thread: requests in turn, the long ones shown and stopped, and a worker that will not answer replaced.

import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { CallReport, JobReport } from '@napex/project/live';
import type { Given, OrgEvents, PreviewOrg, Question, Reply, RunningApex } from './questions.ts';

export type ToWorker<Q extends Question> = { run: number; question: Q; given: Given<Q> };

export type FromWorker = { run: number; job: true } | ({ run: number; job?: never; pending: boolean; jobs?: JobReport[] } & ({ reply: unknown } | { failed: string }));

export interface OrgSource {
  module: string;
  data: unknown;
  execArgv?: string[];
}

export interface OrgTimes {
  slowAfter?: number;
  limit?: number;
  grace?: number;
}

interface Request {
  question: Question;
  given: unknown[];
  what: string;
  done(reply: unknown): void;
  gaveUp(message: string): void;
}

interface Current extends Request {
  run: number;
  stopped?: string;
  timers: NodeJS.Timeout[];
  deadline?: NodeJS.Timeout;
}

const HEAP_MB = 1536;

const stopped = (message: string): CallReport => ({ outcome: { kind: 'stopped', message }, debug: [], warnings: [], ms: 0 });

const ASKED: { [Q in Question]: { what(...given: Given<Q>): string; unanswered(message: string): Reply<Q> } } = {
  call: { what: (call) => `${call.className}.${call.method}`, unanswered: stopped },
  uiCall: { what: (request) => request.adapter, unanswered: stopped },
  userFor: { what: () => 'choosing the user', unanswered: (refused) => ({ refused }) },
  userChoices: { what: () => 'the users to choose from', unanswered: (problem) => ({ users: [], profiles: [], permissionSets: [], permissionSetGroups: [], roles: [], problem }) },
  calloutMocks: { what: () => 'the callout mocks', unanswered: () => [] },
  runJobs: { what: () => 'async jobs', unanswered: (message) => [{ name: 'async jobs', ...stopped(message) }] },
  reload: { what: () => 'reload, with the jobs that were queued', unanswered: () => undefined },
  reset: { what: () => 'reset', unanswered: () => undefined },
  records: { what: (sobject) => `records of ${sobject}`, unanswered: (problem) => ({ records: [], problem }) },
  objectOf: { what: (id) => `record ${id}`, unanswered: (problem) => ({ problem }) },
  check: { what: (className) => `compiling ${className}`, unanswered: (message) => ({ message }) },
};

export function workerOrg(source: OrgSource, { slowAfter = 3000, limit = 60_000, grace = 3000 }: OrgTimes = {}): PreviewOrg {
  const flag = new Int32Array(new SharedArrayBuffer(4));
  let events: OrgEvents = { running: () => {}, lost: () => {}, jobs: () => {} };
  let worker: Worker | undefined;
  const queue: Request[] = [];
  let current: Current | undefined;
  let shown: RunningApex | undefined;
  let pending = false;
  let runs = 0;
  let closed = false;

  const start = (): Worker => {
    const made = new Worker(new URL(`./orgworker${extname(import.meta.url)}`, import.meta.url), {
      workerData: { module: source.module, data: source.data, flag },
      ...(source.execArgv && { execArgv: source.execArgv }),
      resourceLimits: { stackSizeMb: 256, maxOldGenerationSizeMb: HEAP_MB },
    });
    made.on('message', (answer: FromWorker) => {
      if (made !== worker || current?.run !== answer.run) return;
      if (answer.job) return void (current.stopped ?? limitFrom(current));
      pending = answer.pending;
      const request = finish()!;
      if (answer.jobs?.length) events.jobs(withReason(answer.jobs, request.stopped) as JobReport[]);
      if ('failed' in answer) request.gaveUp(answer.failed);
      else request.done(withReason(answer.reply, request.stopped));
      next();
    });
    made.on('error', (err) => replace(made, `the org's thread failed (${(err as Error).message})`));
    made.on('exit', () => replace(made, "the org's thread ended"));
    return made;
  };

  const withReason = (result: unknown, why: string | undefined): unknown => {
    const told = (report: CallReport) => (report.outcome.kind === 'stopped' && why ? { ...report, outcome: { ...report.outcome, message: `${why}; nothing it changed was kept, and the data from before it is as it was` } } : report);
    if (Array.isArray(result)) return result.map((r: JobReport) => (r.outcome ? told(r) : r));
    return result && typeof result === 'object' && 'outcome' in result ? told(result as CallReport) : result;
  };

  const show = (running: RunningApex | undefined) => {
    if (running === shown) return;
    shown = running;
    events.running(running);
  };

  const finish = (): Current | undefined => {
    const request = current;
    request?.timers.forEach(clearTimeout);
    current = undefined;
    show(undefined);
    return request;
  };

  function replace(gone: Worker, why: string): void {
    if (gone !== worker || closed) return;
    worker = undefined;
    pending = false;
    void gone.terminate();
    const message = `${why}, so it was started again and the data went back to the seed`;
    const request = finish();
    events.lost(message);
    request?.gaveUp(message);
    next();
  }

  function limitFrom(request: Current): void {
    clearTimeout(request.deadline);
    request.deadline = setTimeout(() => stop(request.run, `stopped after ${Math.round(limit / 1000)} seconds`), limit);
    request.timers.push(request.deadline);
  }

  function next(): void {
    if (current || closed) return;
    const request = queue.shift();
    if (!request) return;
    const run = ++runs;
    const made: Current = { ...request, run, timers: [] };
    current = made;
    worker ??= start();
    made.timers.push(setTimeout(() => show({ run, what: made.what, since: Date.now() - slowAfter }), slowAfter));
    limitFrom(made);
    worker.postMessage({ run, question: made.question, given: made.given });
  }

  function stop(run: number, why = 'stopped by you'): void {
    const request = current;
    if (!request || request.run !== run || request.stopped) return;
    request.stopped = why;
    Atomics.store(flag, 0, run);
    const asked = worker!;
    request.timers.push(setTimeout(() => replace(asked, `${why}, and the org did not answer the stop`), grace));
  }

  const ask = <Q extends Question>(question: Q, ...given: Given<Q>): Promise<Reply<Q>> =>
    new Promise((resolve) => {
      const { what, unanswered } = ASKED[question] as { what(...args: Given<Q>): string; unanswered(message: string): Reply<Q> };
      if (closed) return resolve(unanswered('the preview has stopped'));
      queue.push({ question, given, what: what(...given), done: (reply) => resolve(reply as Reply<Q>), gaveUp: (message) => resolve(unanswered(message)) });
      next();
    });

  worker = start();

  return {
    ask,
    listen: (heard) => void (events = heard),
    get pendingJobs() {
      return pending;
    },
    get running() {
      return shown;
    },
    stop,
    async close() {
      closed = true;
      finish()?.gaveUp('the preview has stopped');
      for (const request of queue.splice(0)) request.gaveUp('the preview has stopped');
      await worker?.terminate();
    },
  };
}
