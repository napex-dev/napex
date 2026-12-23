// Test.startTest/stopTest and async jobs (docs/explanation/design/tests.md, cases tests/Tst_Future,
// Tst_Queueable, Tst_Batch, Tst_Schedule). Jobs queue in the run; in a test
// they run at Test.stopTest, or when the method ends. @future calls are queued
// by the runtime itself; this plugin queues Queueable and Batchable jobs.

import { countAsyncCall, inJobLimits, locatorOfResult, locatorQuery, markAsyncCounts } from './limits.ts';
import { immutableCopy } from './native-copy.ts';
import { deliverEvents } from './event-bus.ts';
import { inJobCallouts, startTestCallouts, stopTestCallouts, type Refusal } from './callouts.ts';
import { startTestEmail, stopTestEmail } from './messaging.ts';
import { jobAborted } from './abort-job.ts';
import { runningTriggers } from './trigger.ts';
import { checkCron } from './cron-expression.ts';
import { cronRecord, futureRecord, jobRecord, mintId, type JobProgress } from './async-jobs.ts';
import { defineRequest } from './async-request.ts';
import { REQUEST_ID, runBatch } from './batch-run.ts';
import { startBatch, type BatchQueue } from './batch-live.ts';
import { rowsNamed } from './org-store.ts';
import {
  ApexException,
  NotImplementedError,
  boolean,
  definePlugin,
  integer,
  string,
  type ApexObject,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';

interface AsyncState {
  started: boolean;
  stopped: boolean;
  /** Queueable jobs enqueued, per limit context: the method's, then Test.startTest's. */
  queueableJobs: number[];
  /** Names of scheduled jobs (System.schedule). */
  scheduled: Set<string>;
  /** The Queueable (and its finalizer) running now, null outside one. */
  current: JobScope | null;
  /** Duplicate signatures of the Queueables waiting to run. */
  signatures: Set<string>;
}

/** A running Queueable job, and its finalizer's run (docs/explanation/design/tests.md, cases tests/Tst_Finalizer). */
interface JobScope {
  id: Value;
  /** Queueable stack depth: 1 for a job from the test method. */
  depth: number;
  /** AsyncOptions.MaximumQueueableStackDepth of the chain, or null. */
  max: number | null;
  finalizer: Value;
  inFinalizer: boolean;
}

const STATE = {};
const asyncState = (ctx: NativeContext) =>
  ctx.runState<AsyncState>(STATE, () => ({ started: false, stopped: false, queueableJobs: [0], scheduled: new Set(), current: null, signatures: new Set() }));

/** An Id for an AsyncApexJob (707) or CronTrigger (08e). */
function jobId(ctx: NativeContext, prefix: string): Value {
  return string(mintId(ctx, prefix));
}

/** Raised in platform code: the stack trace starts with "(System Code)" (case tests/Tst_Future). */
function systemError(type: string, message: string): ApexException {
  const err = new ApexException(type, message);
  err.systemCode = true;
  return err;
}

/** A context object (QueueableContext, ...) whose methods return the job's Id. */
const context = (ctx: NativeContext, name: string, id: Value) => ctx.newObject({ name, args: [] }, { id });
const contextId = (self: Value) => ((self as { v: ApexObject }).v.native as { id: Value }).id;

/** Queueable jobs one transaction may enqueue: a test method's 50, a Queueable's, finalizer's or future's 1 (cases tests/Tst_Finalizer, tests/Tst_NpspChainFromTrigger). */
const queueableLimit = (ctx: NativeContext) => (asyncState(ctx).current || ctx.asyncKind() === 'future' ? 1 : 50);

/**
 * What a refused DML statement undoes of the jobs its triggers queued, as a function to call when it is refused: the Queueables are
 * dropped and no async call stays counted. A @future call still runs (case tests/Tst_JobsOfRefusedDml).
 */
export function markJobs(ctx: NativeContext): () => void {
  const s = asyncState(ctx);
  const mark = ctx.jobMark();
  const queueables = s.queueableJobs.at(-1)!;
  const counts = markAsyncCounts(ctx);
  return () => {
    ctx.dropJobsSince(mark, 'queueable');
    s.queueableJobs[s.queueableJobs.length - 1] = queueables;
    counts();
  };
}

/** The options of an AsyncOptions object, null where unset. */
interface Options {
  max: number | null;
  delay: number | null;
  signature: string | null;
}

const field = (obj: ApexObject, name: string): Value => {
  for (const [k, v] of obj.fields) if (k.toLowerCase() === name.toLowerCase()) return v;
  return null;
};

function optionsOf(ctx: NativeContext, v: Value): Options {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const o = (v as { v: ApexObject }).v;
  const int = (name: string): number | null => {
    const x = field(o, name);
    return x === null ? null : (x as { v: number }).v;
  };
  const sig = field(o, 'DuplicateSignature');
  return {
    max: int('MaximumQueueableStackDepth'),
    delay: int('MinimumQueueableDelayInMinutes'),
    signature: sig === null ? null : ((sig as { v: ApexObject }).v.native as { key: string }).key,
  };
}

const STACK_DEPTH = 'Maximum stack depth has been reached.';

/**
 * System.enqueueJob in all its forms. The checks are the org's (cases
 * tests/Tst_Finalizer): the delay's range, the stack depth, the signature, the
 * limit of one job per Queueable. In a test the stack depth is 1 unless
 * AsyncOptions say otherwise; a job enqueued from a finalizer starts a chain.
 */
function enqueueQueueable(ctx: NativeContext, job: Value, opts: Options | null, delayArg: number | null): Value {
  if (job === null || job === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const s = asyncState(ctx);
  const parent = s.current;
  const delay = delayArg ?? opts?.delay ?? null;
  if (delay !== null && delay > 10) throw new ApexException('System.InvalidParameterValueException', 'Delay must be less than or equal to 10 minutes');
  if (delay !== null && delay < 0) {
    if (delayArg === null) throw new NotImplementedError('AsyncOptions.MinimumQueueableDelayInMinutes below 0', ctx.loc);
    throw new ApexException('System.InvalidParameterValueException', 'Delay must be greater than or equal to 0 minutes');
  }
  if (opts?.max !== null && opts?.max !== undefined) {
    if (opts.max < 0) throw new NotImplementedError('AsyncOptions.MaximumQueueableStackDepth below 0', ctx.loc);
    if (opts.max === 0) throw new ApexException('System.AsyncException', STACK_DEPTH);
    if (parent && !parent.inFinalizer && parent.max !== null) throw new ApexException('System.AsyncException', 'Cannot reset Maximum Queueable Stack Depth in a queueable');
  }
  // A Queueable's own stack depth against the chain's maximum (1 without one); a finalizer starts a new chain.
  let depth = 1;
  let max = opts?.max ?? null;
  // A trigger the job's DML fires starts a chain of its own, as a finalizer does (case tests/Tst_NpspChainDepth).
  if (parent && !parent.inFinalizer && !runningTriggers(ctx).length) {
    max = max ?? parent.max;
    // Outside a test a chain without a maximum goes on (Apex Developer Guide, Queueable Apex: no limit but in Developer and Trial orgs).
    if (parent.depth >= (max ?? (ctx.runningLive?.() ? Infinity : 1))) throw new ApexException('System.AsyncException', STACK_DEPTH);
    depth = parent.depth + 1;
  }
  const count = ++s.queueableJobs[s.queueableJobs.length - 1]!;
  if (count > queueableLimit(ctx)) {
    if (!parent) throw new NotImplementedError('more than 50 Queueable jobs in a test method', ctx.loc);
    throw new ApexException('System.LimitException', `Too many queueable jobs added to the queue: ${count}`);
  }
  if (opts?.signature) {
    if (s.signatures.has(opts.signature)) throw new ApexException('System.DuplicateMessageException', 'Attempt to enqueue job with duplicate queueable signature');
    s.signatures.add(opts.signature);
  }
  countAsyncCall(ctx, false);
  const id = jobId(ctx, '707');
  const copy = ctx.copy(job);
  const record = jobRecord(ctx, id, job, 'Queueable');
  const signature = opts?.signature ?? null;
  const run = (jc: NativeContext) => inJob(jc, () => runQueueable(jc, copy!, id, depth, max, signature, record), calloutRefusal(jc, copy!, 'undeclared'));
  ctx.enqueue('queueable', run, jobName(job), () => record({ status: 'Failed' }));
  return id;
}

const jobName = (job: Value): string => (job as { v: ApexObject }).v.type.name;

/** An async job's limits and callout state are its own. */
const inJob = <T>(ctx: NativeContext, run: () => T, refusal: Refusal | null = null): T => inJobLimits(ctx, () => inJobCallouts(ctx, run, refusal), refusal === 'scheduled');

/** Why a job of this class may make no callout: it does not implement Database.AllowsCallouts (case tests/Tst_FutureCallout). */
const calloutRefusal = (ctx: NativeContext, job: Value, refusal: Refusal): Refusal | null => (ctx.instanceOf(job, 'Database.AllowsCallouts') ? null : refusal);

/**
 * A top-level class's scheduled job runs at Test.stopTest (cases tests/Tst_ScheduleTopLevel, Tst_ScheduleMore); an inner
 * class's never does (cases tests/Tst_Schedule, Tst_ScheduleInner). What the job queues itself does not run.
 */
function enqueueScheduled(ctx: NativeContext, job: Value, id: Value): void {
  if ((job as { v: ApexObject }).v.type.name.includes('.')) return;
  const copy = ctx.copy(job);
  ctx.enqueue('scheduled', (jc) => {
    if (jobAborted(jc, id)) return;
    const mark = jc.jobMark();
    inJob(jc, () => jc.call(copy, 'execute', [context(jc, 'SchedulableContext', id)]), 'scheduled');
    jc.dropJobsSince(mark);
  });
}

/** Runs a Queueable, then its finalizer (cases tests/Tst_Finalizer). The job's exception goes out after the finalizer ran. */
function runQueueable(ctx: NativeContext, job: Value, id: Value, depth: number, max: number | null, signature: string | null, setStatus: (progress: JobProgress) => void): void {
  const s = asyncState(ctx);
  if (signature) s.signatures.delete(signature);
  if (jobAborted(ctx, id)) return;
  setStatus({ status: 'Processing' });
  const scope: JobScope = { id, depth, max, finalizer: null, inFinalizer: false };
  const outer = s.current;
  s.current = scope;
  s.queueableJobs.push(0);
  let failure: ApexException | null = null;
  try {
    try {
      ctx.call(job, 'execute', [context(ctx, 'QueueableContext', id)]);
      setStatus({ status: 'Completed' });
    } catch (err) {
      if (!(err instanceof ApexException)) throw err;
      failure = err;
    }
    if (scope.finalizer) {
      if (failure?.uncatchable) throw new NotImplementedError(`a finalizer after ${failure.type}, which no catch clause can catch`, ctx.loc);
      scope.inFinalizer = true;
      const fctx = ctx.newObject({ name: 'FinalizerContext', args: [] }, { id, failure });
      // A finalizer that throws replaces the job's failure: its exception is the one Test.stopTest raises (case tests/Tst_FinalizerContextAndFailures).
      ctx.call(scope.finalizer, 'execute', [fctx]);
    }
  } finally {
    s.current = outer;
    s.queueableJobs.pop();
  }
  if (failure) throw failure;
}

/** The exception object of a failure: the thrown one, or one made from the platform's (type and message). */
function exceptionValue(ctx: NativeContext, err: ApexException): Value {
  if (err.object) return { t: 'Ref', v: err.object };
  const type = ctx.findType(err.type);
  if (!type) throw new NotImplementedError(`FinalizerContext.getException() for ${err.type}`, ctx.loc);
  return ctx.construct(type, [string(err.message)]);
}

const NOT_IN_JOB = (name: string) => systemError('System.AsyncException', `${name} is not allowed outside a Queueable of Finalizer execution`);

/** Where a Queueable job's AsyncInfo is read: a Queueable or its finalizer. */
function scopeOf(ctx: NativeContext, name: string): JobScope {
  const cur = asyncState(ctx).current;
  if (!cur) throw NOT_IN_JOB(name);
  return cur;
}

/** The name of a job System.abortJob took off the schedule is free again. */
export function forgetScheduledJob(ctx: NativeContext, name: string): void {
  asyncState(ctx).scheduled.delete(name.toLowerCase());
}

export const asyncPlugin = definePlugin({
  name: 'stdlib/async',
  register(r) {
    // A future's callouts need `callout=true` (case tests/Tst_FutureCallout).
    r.defineFutureHooks({ onCall: (ctx) => countAsyncCall(ctx, true), around: (ctx, run, callout) => inJob(ctx, run, callout ? null : 'undeclared'), track: futureRecord });
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        startTest: {
          params: [],
          returns: 'void',
          impl: (ctx) => {
            const s = asyncState(ctx);
            if (s.started) throw systemError('System.FinalException', 'Testing already started');
            s.started = true;
            s.queueableJobs.push(0);
            startTestCallouts(ctx);
            startTestEmail(ctx);
          },
        },
        // Runs every job queued so far, also before startTest; limits return to the method's (case tests/Tst_Queueable).
        stopTest: {
          params: [],
          returns: 'void',
          impl: (ctx) => {
            const s = asyncState(ctx);
            if (!s.started) throw systemError('System.FinalException', 'Testing has not started');
            if (s.stopped) throw systemError('System.FinalException', 'Testing already stopped');
            s.stopped = true;
            try {
              ctx.runQueuedJobs();
              deliverEvents(ctx);
            } finally {
              s.queueableJobs.pop();
              stopTestCallouts(ctx);
              stopTestEmail(ctx);
            }
          },
        },
        isRunningTest: { params: [], returns: 'Boolean', impl: (ctx) => boolean(ctx.runningTest()) },
      },
    });

    r.defineClass('System', {
      // Recorded as a compile error in the org (cases objects/104).
      absentStatics: ['isFinalizer'],
      statics: {
        enqueueJob: [
          { params: ['Queueable'], returns: 'Id', impl: (ctx, [job]) => enqueueQueueable(ctx, job ?? null, null, null) },
          {
            params: ['Queueable', 'AsyncOptions'],
            returns: 'Id',
            impl: (ctx, [job, options]) => {
              if (job === null || job === undefined) throw new NotImplementedError('System.enqueueJob(null, options)', ctx.loc);
              return enqueueQueueable(ctx, job, optionsOf(ctx, options ?? null), null);
            },
          },
          {
            params: ['Queueable', 'Integer'],
            returns: 'Id',
            impl: (ctx, [job, delay]) => {
              if (delay?.t !== 'Integer') throw new NotImplementedError('System.enqueueJob with a null delay', ctx.loc);
              return enqueueQueueable(ctx, job ?? null, null, delay.v);
            },
          },
        ],
        // The finalizer runs after the job, also when it failed (cases tests/Tst_Finalizer).
        attachFinalizer: {
          params: ['Finalizer'],
          returns: 'void',
          impl: (ctx, [fin]) => {
            const cur = asyncState(ctx).current;
            if (!cur) {
              if (ctx.asyncKind()) throw new NotImplementedError('System.attachFinalizer in a future or batch job', ctx.loc);
              throw new ApexException('System.HandledException', 'System.attachFinalizer(Finalizer) is not allowed in this context');
            }
            if (cur.inFinalizer) throw new NotImplementedError('System.attachFinalizer in a finalizer', ctx.loc);
            // In the org the finalizer is a transaction of its own, which keeps its DML when the job rolls back.
            if (ctx.runningLive?.()) throw new NotImplementedError('a finalizer in a component preview', ctx.loc);
            if (fin === null || fin === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            if (cur.finalizer !== null) throw new ApexException('System.HandledException', 'More than one Finalizer cannot be attached to same Async Apex Job');
            cur.finalizer = fin;
          },
        },
        schedule: {
          params: ['String', 'String', 'Schedulable'],
          returns: 'String',
          impl: (ctx, [name, cron, job]) => {
            if (name?.t === 'String' && cron === null && job) throw new ApexException('System.StringException', "cron expression cannot be 'null'");
            if (name?.t !== 'String' || cron?.t !== 'String' || !job) throw new NotImplementedError('System.schedule with a null argument', ctx.loc);
            checkCron(ctx, cron.v);
            const s = asyncState(ctx);
            const key = name.v.toLowerCase();
            // A live org's earlier transactions are known by their rows.
            const live = ctx.runningLive?.() === true;
            if (live) ctx.warn(`'${name.v}' is scheduled; scheduled jobs do not run in a component preview`);
            if (s.scheduled.has(key) || (live && rowsNamed(ctx, 'CronJobDetail').some((r) => (r.fields.get('name')?.value as { v: string } | null | undefined)?.v.toLowerCase() === key))) throw new ApexException('System.AsyncException', `The Apex job named "${name.v}" is already scheduled for execution.`);
            const id = jobId(ctx, '08e');
            cronRecord(ctx, id, name.v, cron.v);
            // The scheduled job's AsyncApexJob row stays Queued, also after it ran (cases tests/Tst_ScheduleDiagnose, Tst_ScheduleTopLevel).
            jobRecord(ctx, jobId(ctx, '707'), job, 'ScheduledApex', undefined, (id as { v: string }).v);
            s.scheduled.add(key);
            if (!live) enqueueScheduled(ctx, job, id);
            return id;
          },
        },
        isFuture: { params: [], returns: 'Boolean', impl: (ctx) => boolean(ctx.asyncKind() === 'future') },
        isQueueable: { params: [], returns: 'Boolean', impl: (ctx) => boolean(ctx.asyncKind() === 'queueable' && !asyncState(ctx).current?.inFinalizer) },
        isBatch: { params: [], returns: 'Boolean', impl: (ctx) => boolean(ctx.asyncKind() === 'batch') },
        isScheduled: { params: [], returns: 'Boolean', impl: (ctx) => boolean(ctx.asyncKind() === 'scheduled') },
      },
    });

    r.defineClass('Limits', {
      namespace: 'System',
      statics: {
        getQueueableJobs: { params: [], returns: 'Integer', impl: (ctx) => integer(asyncState(ctx).queueableJobs.at(-1)!) },
        getLimitQueueableJobs: { params: [], returns: 'Integer', impl: (ctx) => integer(queueableLimit(ctx)) },
      },
    });

    // Finalizers, AsyncOptions and AsyncInfo (cases tests/Tst_Finalizer).
    r.defineClass('Finalizer', { namespace: 'System' });
    r.defineClass('ParentJobResult', { namespace: 'System', enumValues: ['SUCCESS', 'UNHANDLED_EXCEPTION'] });
    const failureOf = (self: Value) => ((self as { v: ApexObject }).v.native as { failure: ApexException | null }).failure;
    r.defineClass('FinalizerContext', {
      namespace: 'System',
      instance: {
        getResult: { params: [], returns: 'ParentJobResult', impl: (ctx, self) => ctx.enumValue('ParentJobResult', failureOf(self) ? 'UNHANDLED_EXCEPTION' : 'SUCCESS') },
        getException: { params: [], returns: 'Exception', impl: (ctx, self) => (failureOf(self) ? exceptionValue(ctx, failureOf(self)!) : null) },
        getAsyncApexJobId: { params: [], returns: 'Id', impl: (_, self) => contextId(self) },
        getRequestId: { params: [], returns: 'String', impl: () => string(REQUEST_ID) },
      },
    });
    r.defineClass('AsyncOptions', {
      namespace: 'System',
      fields: { MaximumQueueableStackDepth: 'Integer', MinimumQueueableDelayInMinutes: 'Integer', DuplicateSignature: 'System.QueueableDuplicateSignature' },
      constructors: [{ params: [], impl: () => {} }],
    });
    r.defineClass('AsyncInfo', {
      namespace: 'System',
      statics: {
        getCurrentQueueableStackDepth: { params: [], returns: 'Integer', impl: (ctx) => integer(scopeOf(ctx, 'getCurrentQueueableStackDepth').depth) },
        getMaximumQueueableStackDepth: {
          params: [],
          returns: 'Integer',
          impl: (ctx) => {
            const max = scopeOf(ctx, 'getMaximumQueueableStackDepth').max;
            return max === null ? null : integer(max);
          },
        },
        hasMaxStackDepth: { params: [], returns: 'Boolean', impl: (ctx) => boolean(scopeOf(ctx, 'hasMaxStackDepth').max !== null) },
      },
    });

    // A signature: the same parts in the same order make a duplicate, of any job class (case signatureOrderAndClass).
    r.defineClass('QueueableDuplicateSignature', { namespace: 'System' });
    const parts = (self: Value) => ((self as { v: ApexObject }).v.native as { parts: string[] }).parts;
    const add = (type: string, apex: string) => ({
      params: [apex],
      returns: 'System.QueueableDuplicateSignature.Builder',
      impl: (ctx: NativeContext, self: Value, [v]: Value[]) => {
        if (v === null || v === undefined) throw new NotImplementedError(`QueueableDuplicateSignature.Builder.add${type} with null`, ctx.loc);
        parts(self).push(`${type}:${ctx.toString(v)}`);
        return self;
      },
    });
    r.defineClass('QueueableDuplicateSignature.Builder', {
      namespace: 'System',
      constructors: [{ params: [], impl: (_, self) => void (self.native = { parts: [] as string[] }) }],
      instance: {
        addId: add('Id', 'Id'),
        addInteger: add('Integer', 'Integer'),
        addString: add('String', 'String'),
        build: {
          params: [],
          returns: 'System.QueueableDuplicateSignature',
          impl: (ctx, self) => ctx.newObject({ name: 'System.QueueableDuplicateSignature', args: [] }, { key: parts(self).join('\n') }),
        },
      },
    });

    defineRequest(r);

    const executeBatch = (ctx: NativeContext, job: Value, size: number): Value => {
      if (size < 1) throw new ApexException('System.InvalidParameterValueException', 'batchSize must be greater than or equal to one');
      if (job === null) throw new ApexException('System.NullPointerException', "Argument 'batchable' cannot be null");
      const id = jobId(ctx, '707');
      const copy = ctx.copy(job);
      const record = jobRecord(ctx, id, job, 'BatchApex');
      const batchJob = (jc: NativeContext, run: () => void) => inJob(jc, run, calloutRefusal(jc, copy, 'batch'));
      const queue: BatchQueue = (from, part, fatal) => from.enqueue('batch', (jc) => batchJob(jc, () => void (jobAborted(jc, id) || part(jc))), jobName(job), fatal ? () => record({ status: 'Failed' }) : undefined);
      // In a test the whole batch is one job; in a live org each part of it is (batch-live.ts).
      if (ctx.runningLive?.()) queue(ctx, (jc) => startBatch(jc, copy, size, id, record, queue), true);
      else ctx.enqueue('batch', (jc) => batchJob(jc, () => runBatch(jc, copy, size, id, record)), jobName(job));
      return id;
    };
    /** The SOQL string of Database.query or getQueryLocator; null is a gap until the org's error is recorded. */
    const soqlText = (ctx: NativeContext, q: Value | undefined): string => {
      if (q?.t !== 'String') throw new NotImplementedError('SOQL given as a null string', ctx.loc);
      return q.v;
    };
    const locator = (ctx: NativeContext, rows: Value, query?: string) => ctx.newObject({ name: 'Database.QueryLocator', args: [] }, { rows, query });
    r.defineClass('Database', {
      statics: {
        executeBatch: [
          { params: ['Database.Batchable'], returns: 'Id', impl: (ctx, [job]) => executeBatch(ctx, job ?? null, 200) },
          {
            params: ['Database.Batchable', 'Integer'],
            returns: 'Id',
            impl: (ctx, [job, size]) => {
              if (size?.t !== 'Integer') throw new NotImplementedError('Database.executeBatch with a null batch size', ctx.loc);
              return executeBatch(ctx, job ?? null, size.v);
            },
          },
        ],
        getQueryLocator: [
          { params: ['String'], returns: 'Database.QueryLocator', impl: (ctx, [q]) => locator(ctx, locatorQuery(ctx, () => ctx.query(soqlText(ctx, q))), soqlText(ctx, q)) },
          { params: ['List<SObject>'], returns: 'Database.QueryLocator', impl: (ctx, [rows]) => locator(ctx, locatorOfResult(ctx, rows)) },
        ],
      },
    });

    // System interfaces a class implements, and the contexts jobs get.
    for (const name of ['Queueable', 'Schedulable']) r.defineClass(name, { namespace: 'System' });
    for (const name of ['Batchable', 'Stateful', 'AllowsCallouts', 'RaisesPlatformEvents']) r.defineClass(name, { namespace: 'Database' });
    r.defineClass('QueryLocator', { namespace: 'Database' });
    // A context holds only its job's Id, a value: a job holding one gets the same.
    const getId = { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => contextId(self) };
    r.defineClass('QueueableContext', { namespace: 'System', copy: immutableCopy, instance: { getJobId: getId } });
    r.defineClass('SchedulableContext', { namespace: 'System', copy: immutableCopy, instance: { getTriggerId: getId } });
    r.defineClass('BatchableContext', {
      namespace: 'Database',
      copy: immutableCopy,
      instance: { getJobId: getId, getChildJobId: { params: [], returns: 'Id', impl: () => null } },
    });
  },
});
