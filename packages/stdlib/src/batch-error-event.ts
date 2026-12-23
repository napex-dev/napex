// The BatchApexErrorEvent a Database.RaisesPlatformEvents batch publishes when start, execute or finish throws (case tests/Tst_BatchErrorEvent).

import {
  NotImplementedError,
  boolean,
  datetimeValue,
  findField,
  getField,
  newSObject,
  nowMs,
  setField,
  sobjectOf,
  string,
  type ApexException,
  type ApexObject,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { enqueueEvent } from './event-bus.ts';
import { jobRecord, mintId } from './async-jobs.ts';

export type BatchPhase = 'START' | 'EXECUTE' | 'FINISH';

/** The Ids of the records of a failed scope, comma separated. A scope of anything else is a Gap until the org's text is recorded. */
function scopeText(ctx: NativeContext, scope: Value[]): string {
  const ids = scope.map((item) => {
    const s = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    const id = s && findField(s.describe, 'Id') ? getField(s, findField(s.describe, 'Id')!) : null;
    return id?.t === 'String' ? id.v : null;
  });
  if (ids.some((id) => id === null)) throw new NotImplementedError('BatchApexErrorEvent.JobScope of a scope that is not saved records', ctx.loc);
  return ids.join(',');
}

/**
 * Publishes the event of a batch that threw in `phase`, when the batch class raises platform events. The event names the job as
 * 15 characters; for the execute phase it names the worker job of the scope, a job of its own that follows the batch job.
 * START and FINISH carry no scope. The exception still goes on to the caller, and the event reaches its triggers at the next delivery.
 */
export function raiseBatchError(ctx: NativeContext, job: Value, batch: { id: Value; requestId: string }, phase: BatchPhase, err: ApexException, scope?: Value[]): void {
  if (!ctx.instanceOf(job, 'Database.RaisesPlatformEvents')) return;
  const describe = ctx.sobject('BatchApexErrorEvent');
  if (!describe) return;
  let jobId = (batch.id as { v: string }).v;
  if (phase === 'EXECUTE') {
    // The scope ran in a worker job, still Queued in its row when it failed (case tests/Tst_BatchErrorEvent).
    const worker = mintId(ctx, '707');
    jobRecord(ctx, string(worker), job, 'BatchApexWorker', jobId)({ status: 'Queued', items: { processed: 0, total: 1 } });
    jobId = worker;
  }
  const event: ApexObject = newSObject(describe);
  const set = (name: string, v: Value) => setField(sobjectOf(event)!, findField(describe, name)!, v);
  set('AsyncApexJobId', string(jobId.slice(0, 15)));
  set('Phase', string(phase));
  set('ExceptionType', string(err.type));
  set('Message', string(err.message));
  set('StackTrace', string(ctx.stackTraceOf(err)));
  set('RequestId', string(batch.requestId));
  set('DoesExceedJobScopeMaxLength', boolean(false));
  if (scope) set('JobScope', string(scopeText(ctx, scope)));
  enqueueEvent(ctx, event, 1, datetimeValue(nowMs()));
}
