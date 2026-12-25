// Database.executeBatch: queues a batch job, run whole in a test and in parts in a live org.

import { ApexException, string, type Value } from '@napex/apex-model';
import { countAsyncCall, jobAborted } from '../../records/index.ts';
import type { JobHost } from '../job-host.ts';
import { jobRecord } from '../job-rows.ts';
import { calloutRefusal, enqueue, inJob } from '../queue.ts';
import { startBatch, type BatchQueue } from './batch-live.ts';
import { runBatch } from './batch-run.ts';

export function executeBatch(host: JobHost, job: Value, size: number): Value {
  const { run } = host;
  if (size < 1) throw new ApexException('System.InvalidParameterValueException', 'batchSize must be greater than or equal to one');
  if (job === null) throw new ApexException('System.NullPointerException', "Argument 'batchable' cannot be null");
  countAsyncCall(run, false, host.loc);
  const id = string(run.store.records.mint('707'));
  const copy = host.copy(job);
  const row = jobRecord(run, id, job, 'BatchApex');
  const name = (job as { v: { type: { name: string } } }).v.type.name;
  const batchJob = (at: JobHost, work: () => void) => inJob(at.run, work, calloutRefusal(at, copy, 'batch'));
  if (!run.host.runningLive()) {
    enqueue(host, { kind: 'batch', name, run: (at) => batchJob(at, () => runBatch(at, copy, size, id, row)) });
    return id;
  }
  const queue: BatchQueue = (from, part, onFailure) =>
    enqueue(from, {
      kind: 'batch',
      name,
      run: (at) => batchJob(at, () => void (jobAborted(at.run, id) || part(at))),
      ...(onFailure && { failed: (at, error) => row(at.run, onFailure(error)) }),
    });
  const worker = (at: JobHost) => jobRecord(at.run, string(at.run.store.records.mint('707')), job, 'BatchApexWorker', (id as { v: string }).v);
  row(run, { status: 'Holding' });
  queue(host, (at) => startBatch(at, copy, size, id, { job: row, worker }, queue), (error) => ({ status: 'Failed', items: { processed: 1, total: 0 }, errors: 1, error }));
  return id;
}
