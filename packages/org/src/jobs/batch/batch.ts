// Database.executeBatch: queues a batch job, run whole in a test and in parts in a live org.

import { ApexException, string, type Value } from '@napex/apex-model';
import { countAsyncCall, inLimitContext, jobAborted, markDml, ORGANIZATION_ID, type OrgRun } from '../../records/index.ts';
import type { JobHost } from '../job-host.ts';
import { jobRecord, type JobRow } from '../job-rows.ts';
import { calloutRefusal, enqueue, serialized } from '../queue.ts';
import { startBatch, type BatchQueue } from './batch-live.ts';
import { runBatch } from './batch-run.ts';

export function executeBatch(host: JobHost, job: Value, size: number): Value {
  const { run } = host;
  if (size < 1) throw new ApexException('System.InvalidParameterValueException', 'batchSize must be greater than or equal to one');
  if (job === null) throw new ApexException('System.NullPointerException', "Argument 'batchable' cannot be null");
  countAsyncCall(run, false, host.loc);
  markDml(run);
  const id = string(run.store.records.mint('707'));
  const held = serialized(host, job);
  const row = jobRecord(run, id, job, 'BatchApex');
  const name = (job as { v: { type: { name: string } } }).v.type.name;
  if (held.refused !== undefined) return refusedBatch(host, id, name, row, held.refused);
  const { copy } = held;
  const aborted = (at: OrgRun) => jobAborted(at, id);
  const batchJob = (at: JobHost, work: () => void) => inLimitContext(at.run, 'batch', work, calloutRefusal(at, copy, 'batch'));
  if (!run.host.runningLive()) {
    enqueue(host, { kind: 'batch', name, aborted, run: (at) => batchJob(at, () => void (aborted(at.run) || runBatch(at, copy, size, id, row))) });
    return id;
  }
  const queue: BatchQueue = (from, part, onFailure) =>
    enqueue(from, {
      kind: 'batch',
      name,
      run: (at) => batchJob(at, () => void (aborted(at.run) || part(at))),
      ...(onFailure && { failed: (at, error) => row(at.run, onFailure(error)) }),
    });
  const worker = (at: JobHost) => jobRecord(at.run, string(at.run.store.records.mint('707')), job, 'BatchApexWorker', (id as { v: string }).v);
  row(run, { status: 'Holding' });
  queue(host, (at) => startBatch(at, copy, size, id, { job: row, worker }, queue), (error) => ({ status: 'Failed', items: { processed: 1, total: 0 }, errors: 1, error }));
  return id;
}

function refusedBatch(host: JobHost, id: Value, name: string, row: JobRow, refused: string): Value {
  const { run } = host;
  if (host.runningTest) {
    row(run, { status: 'Failed' });
    throw new ApexException('System.AsyncException', 'Script-thrown exception');
  }
  row(run, { status: 'Holding' });
  const detail = `Job failed on Org ${ORGANIZATION_ID.slice(0, 15)}. Error occurred on serialization: Not Serializable: ${refused}`;
  enqueue(host, { kind: 'batch', name, run: (at) => void (jobAborted(at.run, id) || row(at.run, { status: 'Failed', detail })) });
  return id;
}
