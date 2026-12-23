// The host side of the org's worker thread: requests in turn, the long ones shown and stopped, and a worker that will not answer replaced.

import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import type { CallReport, JobReport, UserChoices } from '@napex/project';
import type { Caller, OrgEvents, PreviewOrg, RunningApex } from './org.ts';
import type { OrgAnswer, OrgRequest } from './orgworker.ts';

/** How the worker opens the org: a module that exports `openOrg(data): LiveOrg`, and the data it takes. */
export interface OrgSource {
  module: string;
  data: unknown;
  /** Node flags for the worker, when it must not inherit this process's. */
  execArgv?: string[];
}

export interface OrgTimes {
  /** How long a request runs before it is shown as running. */
  slowAfter?: number;
  /** How long it runs before it is stopped. */
  limit?: number;
  /** How long a stop may take before the worker is ended. */
  grace?: number;
}

interface Request {
  method: OrgRequest['method'];
  args: unknown[];
  as?: Caller;
  /** What is running, as the log names it. */
  what: string;
  done(result: unknown): void;
  /** Answers a request that was stopped or could not be answered. */
  gaveUp(message: string): void;
}

interface Current extends Request {
  run: number;
  /** Why it was told to stop. */
  stopped?: string;
  timers: NodeJS.Timeout[];
  /** The one of `timers` that stops it at the limit. */
  deadline?: NodeJS.Timeout;
}

const HEAP_MB = 1536;

export function workerOrg(source: OrgSource, { slowAfter = 3000, limit = 60_000, grace = 3000 }: OrgTimes = {}): PreviewOrg {
  /** The number of the request to stop, read by the interpreter as it runs. */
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
      // Apex allows 1,000 nested calls; the main thread gets that from --stack-size.
      resourceLimits: { stackSizeMb: 256, maxOldGenerationSizeMb: HEAP_MB },
    });
    made.on('message', (answer: OrgAnswer) => {
      if (made !== worker || current?.run !== answer.run) return;
      // Each queued job has the limit to itself, and so has what the request does after them.
      if (answer.job) return void (current.stopped ?? limitFrom(current));
      pending = answer.pending;
      const request = finish()!;
      if (answer.jobs?.length) events.jobs(withReason(answer.jobs, request.stopped) as JobReport[]);
      if ('failed' in answer) request.gaveUp(answer.failed);
      else request.done(withReason(answer.result, request.stopped));
      next();
    });
    made.on('error', (err) => replace(made, `the org's thread failed (${(err as Error).message})`));
    made.on('exit', () => replace(made, "the org's thread ended"));
    return made;
  };

  /** A stopped call or job says why it was stopped, which only this side knows. */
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

  /** The worker is gone or will not answer: a new one, which starts from the seed data. */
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

  /** Stops the request the limit from now. */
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
    worker.postMessage({ run, method: made.method, args: made.args, as: made.as } satisfies OrgRequest);
  }

  function stop(run: number, why = 'stopped by you'): void {
    const request = current;
    if (!request || request.run !== run || request.stopped) return;
    request.stopped = why;
    Atomics.store(flag, 0, run);
    const asked = worker!;
    // Apex looks at the flag at every loop and call; what does not (a huge query, a regular expression) is ended with its thread.
    request.timers.push(setTimeout(() => replace(asked, `${why}, and the org did not answer the stop`), grace));
  }

  const ask = <T>(method: OrgRequest['method'], args: unknown[], what: string, failed: (message: string) => T, as?: Caller): Promise<T> =>
    new Promise((resolve) => {
      if (closed) return resolve(failed('the preview has stopped'));
      queue.push({ method, args, what, as, done: (result) => resolve(result as T), gaveUp: (message) => resolve(failed(message)) });
      next();
    });

  const report = (kind: 'stopped' | 'problem', message: string): CallReport => ({ outcome: { kind, message }, debug: [], warnings: [], ms: 0 });

  // Started now, so the project is open by the first call.
  worker = start();

  return {
    listen: (given) => void (events = given),
    call: (call, as = {}) => ask('call', [call], `${call.className}.${call.method}`, (message) => report('stopped', message), as),
    uiCall: (request, as = {}) => ask('uiCall', [request], request.adapter, (message) => report('stopped', message), as),
    userFor: (as) => ask('userFor', [], 'choosing the user', (refused) => ({ refused }), as),
    userChoices: () => ask('userChoices', [], 'the users to choose from', (): UserChoices => ({ users: [], profiles: [], permissionSets: [], permissionSetGroups: [], roles: [] })),
    calloutMocks: () => ask('calloutMocks', [], 'the callout mocks', () => []),
    runJobs: () => ask('runJobs', [], 'async jobs', (message) => [{ name: 'async jobs', ...report('stopped', message) }]),
    reload: () => ask('reload', [], 'reload, with the jobs that were queued', () => undefined),
    reset: () => ask('reset', [], 'reset', () => undefined),
    records: (sobject, search, size) => ask('records', [sobject, search, size], `records of ${sobject}`, () => []),
    objectOf: (id) => ask('objectOf', [id], `record ${id}`, () => undefined),
    check: (className) => ask('check', [className], `compiling ${className}`, (message) => ({ message })),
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
