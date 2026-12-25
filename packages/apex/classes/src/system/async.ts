// Test.startTest and stopTest, System's job methods, AsyncInfo and the finalizer classes.

import { ApexException, NotImplementedError, boolean, defineNativeClasses, integer, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { jobHost, orgRun } from '../apex-host/index.ts';
import { immutableCopy } from '@napex/apex-values';
import { REQUEST_ID, abortJob, attachFinalizer, currentScope, enqueueQueueable, queueableLimit, schedule, startTest, stopTest, type QueueableOptions } from '@napex/org/jobs';
import { inQueueableBody, queueableJobsAdded, runningJobKind } from '@napex/org/records';
import { contextId, defineBatchJobs } from '../database/batch-jobs.ts';
import { defineRequest } from './async-request.ts';
import { defineSignatures } from './duplicate-signature.ts';

const field = (obj: ApexObject, name: string): Value => {
  for (const [k, v] of obj.fields) if (k.toLowerCase() === name.toLowerCase()) return v;
  return null;
};

function optionsOf(v: Value): QueueableOptions {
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

function exceptionValue(ctx: NativeContext, err: ApexException): Value {
  if (err.object) return { t: 'Ref', v: err.object };
  const type = ctx.findType(err.type);
  if (!type) throw new NotImplementedError(`FinalizerContext.getException() for ${err.type}`, ctx.loc);
  return ctx.construct(type, [string(err.message)]);
}

export const asyncClasses = defineNativeClasses({
  name: 'apex-classes/async',
  register(r) {
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        startTest: { params: [], returns: 'void', impl: (ctx) => startTest(orgRun(ctx)) },
        stopTest: { params: [], returns: 'void', impl: (ctx) => stopTest(jobHost(ctx)) },
        isRunningTest: { params: [], returns: 'Boolean', impl: (ctx) => boolean(ctx.runningTest()) },
      },
    });

    const running = (kind: string) => ({ params: [], returns: 'Boolean', impl: (ctx: NativeContext) => boolean(runningJobKind(orgRun(ctx)) === kind) });
    r.defineClass('System', {
      absentStatics: ['isFinalizer'],
      statics: {
        enqueueJob: [
          { params: ['Queueable'], returns: 'Id', impl: (ctx, [job]) => enqueueQueueable(jobHost(ctx), job ?? null, null, null) },
          {
            params: ['Queueable', 'AsyncOptions'],
            returns: 'Id',
            impl: (ctx, [job, options]) => {
              if (job === null || job === undefined) throw new NotImplementedError('System.enqueueJob(null, options)', ctx.loc);
              return enqueueQueueable(jobHost(ctx), job, optionsOf(options ?? null), null);
            },
          },
          {
            params: ['Queueable', 'Integer'],
            returns: 'Id',
            impl: (ctx, [job, delay]) => {
              if (delay?.t !== 'Integer') throw new NotImplementedError('System.enqueueJob with a null delay', ctx.loc);
              return enqueueQueueable(jobHost(ctx), job ?? null, null, delay.v);
            },
          },
        ],
        attachFinalizer: { params: ['Finalizer'], returns: 'void', impl: (ctx, [finalizer]) => attachFinalizer(jobHost(ctx), finalizer ?? null) },
        schedule: {
          params: ['String', 'String', 'Schedulable'],
          returns: 'String',
          impl: (ctx, [name, cron, job]) => {
            if (name?.t === 'String' && cron === null && job) throw new ApexException('System.StringException', "cron expression cannot be 'null'");
            if (name?.t !== 'String' || cron?.t !== 'String' || !job) throw new NotImplementedError('System.schedule with a null argument', ctx.loc);
            const id = schedule(jobHost(ctx), name.v, cron.v, job);
            if (ctx.runningLive()) ctx.warn(`'${name.v}' is scheduled; scheduled jobs do not run in a component preview`);
            return id;
          },
        },
        abortJob: {
          params: ['String'],
          returns: 'void',
          impl: (ctx, [id]) => {
            if (id === null || id === undefined) throw new ApexException('System.StringException', "jobId expression cannot be 'null'");
            abortJob(orgRun(ctx), (id as { v: string }).v);
          },
        },
        isFuture: running('future'),
        isQueueable: { params: [], returns: 'Boolean', impl: (ctx) => boolean(inQueueableBody(orgRun(ctx))) },
        isBatch: running('batch'),
        isScheduled: running('scheduled'),
      },
    });

    r.defineClass('Limits', {
      namespace: 'System',
      statics: {
        getQueueableJobs: { params: [], returns: 'Integer', impl: (ctx) => integer(queueableJobsAdded(orgRun(ctx))) },
        getLimitQueueableJobs: { params: [], returns: 'Integer', impl: (ctx) => integer(queueableLimit(orgRun(ctx))) },
      },
    });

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
        getCurrentQueueableStackDepth: { params: [], returns: 'Integer', impl: (ctx) => integer(currentScope(orgRun(ctx), 'getCurrentQueueableStackDepth').depth) },
        getMaximumQueueableStackDepth: {
          params: [],
          returns: 'Integer',
          impl: (ctx) => {
            const { max } = currentScope(orgRun(ctx), 'getMaximumQueueableStackDepth');
            return max === null ? null : integer(max);
          },
        },
        hasMaxStackDepth: { params: [], returns: 'Boolean', impl: (ctx) => boolean(currentScope(orgRun(ctx), 'hasMaxStackDepth').max !== null) },
      },
    });

    defineSignatures(r);
    defineRequest(r);
    defineBatchJobs(r);

    for (const name of ['Queueable', 'Schedulable']) r.defineClass(name, { namespace: 'System' });
    const getId = { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => contextId(self) };
    r.defineClass('QueueableContext', { namespace: 'System', copy: immutableCopy, instance: { getJobId: getId } });
    r.defineClass('SchedulableContext', { namespace: 'System', copy: immutableCopy, instance: { getTriggerId: getId } });
  },
});
