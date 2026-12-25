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
  type Value,
} from '@napex/apex-model';
import { enqueueEvent } from '../../saving/index.ts';
import type { JobHost } from '../job-host.ts';
import { jobRecord } from '../job-rows.ts';

export type BatchPhase = 'START' | 'EXECUTE' | 'FINISH';

function scopeText(host: JobHost, scope: Value[]): string {
  const ids = scope.map((item) => {
    const s = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    const id = s && findField(s.describe, 'Id') ? getField(s, findField(s.describe, 'Id')!) : null;
    return id?.t === 'String' ? id.v : null;
  });
  if (ids.some((id) => id === null)) throw new NotImplementedError('BatchApexErrorEvent.JobScope of a scope that is not saved records', host.loc);
  return ids.join(',');
}

export function raiseBatchError(host: JobHost, job: Value, batch: { id: Value; requestId: string }, phase: BatchPhase, err: ApexException, scope?: Value[]): void {
  const { run } = host;
  if (!host.instanceOf(job, 'Database.RaisesPlatformEvents')) return;
  const describe = run.host.sobject('BatchApexErrorEvent');
  if (!describe) return;
  let jobId = (batch.id as { v: string }).v;
  if (phase === 'EXECUTE') {
    const worker = run.store.records.mint('707');
    jobRecord(run, string(worker), job, 'BatchApexWorker', jobId)(run, { status: 'Queued', items: { processed: 0, total: 1 } });
    jobId = worker;
  }
  const event: ApexObject = newSObject(describe);
  const set = (name: string, v: Value) => setField(sobjectOf(event)!, findField(describe, name)!, v);
  set('AsyncApexJobId', string(jobId.slice(0, 15)));
  set('Phase', string(phase));
  set('ExceptionType', string(err.type));
  set('Message', string(err.message));
  set('StackTrace', string(host.stackTrace(err)));
  set('RequestId', string(batch.requestId));
  set('DoesExceedJobScopeMaxLength', boolean(false));
  if (scope) set('JobScope', string(scopeText(host, scope)));
  enqueueEvent(run, event, 1, datetimeValue(nowMs()));
}
