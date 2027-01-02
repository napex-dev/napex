// System.enqueueJob, a Queueable's run with its finalizer, and attaching one (cases tests/Tst_Finalizer).

import { ApexException, NotImplementedError, string, type Value } from '@napex/apex-model';
import { claimSignature, countAsyncCall, countQueueable, inFinalizerContext, inLimitContext, jobAborted, markDml, type JobScope, type OrgRun } from '../records/index.ts';
import type { JobHost } from './job-host.ts';
import { jobRecord, type JobRow } from './job-rows.ts';
import { calloutRefusal, enqueue, serializedCopy } from './queue.ts';

export interface QueueableOptions {
  max: number | null;
  delay: number | null;
  signature: string | null;
}

const STACK_DEPTH = 'Maximum stack depth has been reached.';

const enqueuesOne = ({ current, running }: OrgRun['jobs']): boolean => current !== null || running === 'future' || running === 'batch';

export const queueableLimit = (run: OrgRun): number => (enqueuesOne(run.jobs) ? 1 : 50);

function duplicateSignature(inTest: boolean): ApexException {
  const [type, message] = ['System.DuplicateMessageException', 'Attempt to enqueue job with duplicate queueable signature'];
  if (!inTest) return new ApexException(type, message);
  return Object.assign(new ApexException(type, message, null), { noApexFrame: true });
}

export function enqueueQueueable(host: JobHost, job: Value, opts: QueueableOptions | null, delayArg: number | null): Value {
  const { run } = host;
  if (job === null || job === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const parent = run.jobs.current;
  const delay = delayArg ?? opts?.delay ?? null;
  if (delay !== null && delay > 10) throw new ApexException('System.InvalidParameterValueException', 'Delay must be less than or equal to 10 minutes');
  if (delay !== null && delay < 0) {
    if (delayArg === null) throw new NotImplementedError('AsyncOptions.MinimumQueueableDelayInMinutes below 0', host.loc);
    throw new ApexException('System.InvalidParameterValueException', 'Delay must be greater than or equal to 0 minutes');
  }
  if (opts?.max !== null && opts?.max !== undefined) {
    if (opts.max < 0) throw new NotImplementedError('AsyncOptions.MaximumQueueableStackDepth below 0', host.loc);
    if (opts.max === 0) throw new ApexException('System.AsyncException', STACK_DEPTH);
    if (parent && !parent.inFinalizer && parent.max !== null) throw new ApexException('System.AsyncException', 'Cannot reset Maximum Queueable Stack Depth in a queueable');
  }
  let depth = 1;
  let max = opts?.max ?? null;
  if (parent && !parent.inFinalizer && !run.saves.triggers.length) {
    max = max ?? parent.max;
    if (parent.depth >= (max ?? (run.host.runningLive() ? Infinity : 1))) throw new ApexException('System.AsyncException', STACK_DEPTH);
    depth = parent.depth + 1;
  }
  const count = countQueueable(run);
  if (count > queueableLimit(run)) {
    if (!enqueuesOne(run.jobs)) throw new NotImplementedError('more than 50 Queueable jobs in a test method', host.loc);
    throw new ApexException('System.LimitException', `Too many queueable jobs added to the queue: ${count}`);
  }
  const signature = opts?.signature ?? null;
  if (signature !== null && !claimSignature(run, signature)) throw duplicateSignature(host.runningTest);
  countAsyncCall(run, false, host.loc);
  markDml(run);
  const id = string(run.store.records.mint('707'));
  const copy = serializedCopy(host, job);
  const row = jobRecord(run, id, job, 'Queueable');
  let stuck = false;
  enqueue(host, {
    kind: 'queueable',
    name: (job as { v: { type: { name: string } } }).v.type.name,
    aborted: (at) => jobAborted(at, id),
    run: (at) => inLimitContext(at.run, 'queueable', () => runQueueable(at, copy, { id, depth, max, finalizer: null, inFinalizer: false }, signature, row, () => void (stuck = true)), calloutRefusal(at, copy, 'undeclared')),
    failed: (at, error) => row(at.run, stuck ? { status: 'Processing' } : { status: 'Failed', detail: error }),
  });
  return id;
}

function runQueueable(host: JobHost, job: Value, scope: JobScope, signature: string | null, row: JobRow, leftProcessing: () => void): void {
  const { run } = host;
  const state = run.jobs;
  const { id } = scope;
  if (signature !== null) state.signatures.delete(signature);
  if (jobAborted(run, id)) return;
  row(run, { status: 'Processing' });
  const context = (name: string, held: object) => host.newObject(name, held);
  const outer = state.current;
  state.current = scope;
  let failure: ApexException | null = null;
  try {
    try {
      host.call(job, 'execute', [context('QueueableContext', { id })]);
      row(run, { status: 'Completed' });
    } catch (err) {
      if (!(err instanceof ApexException)) throw err;
      failure = err;
    }
    if (failure && !host.runningTest && host.keptTraceFromEnqueue(failure)) {
      if (scope.finalizer) throw new NotImplementedError('a finalizer after a job that throws an exception it was queued with', host.loc);
      leftProcessing();
    }
    if (scope.finalizer) {
      if (failure?.uncatchable) throw new NotImplementedError(`a finalizer after ${failure.type}, which no catch clause can catch`, host.loc);
      scope.inFinalizer = true;
      const { finalizer } = scope;
      inFinalizerContext(run, () => host.call(finalizer, 'execute', [context('FinalizerContext', { id, failure })]));
    }
  } finally {
    state.current = outer;
  }
  if (failure) throw failure;
}

export function attachFinalizer(host: JobHost, finalizer: Value): void {
  const { run } = host;
  const scope = run.jobs.current;
  if (!scope) {
    if (run.jobs.running) throw new NotImplementedError('System.attachFinalizer in a future or batch job', host.loc);
    throw new ApexException('System.HandledException', 'System.attachFinalizer(Finalizer) is not allowed in this context');
  }
  if (scope.inFinalizer) throw new NotImplementedError('System.attachFinalizer in a finalizer', host.loc);
  if (run.host.runningLive()) throw new NotImplementedError('a finalizer in a component preview', host.loc);
  if (finalizer === null || finalizer === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  if (scope.finalizer !== null) throw new ApexException('System.HandledException', 'More than one Finalizer cannot be attached to same Async Apex Job');
  scope.finalizer = finalizer;
}

export function currentScope(run: OrgRun, asked: string): JobScope {
  const scope = run.jobs.current;
  if (scope) return scope;
  const err = new ApexException('System.AsyncException', `${asked} is not allowed outside a Queueable of Finalizer execution`);
  err.systemCode = true;
  throw err;
}
