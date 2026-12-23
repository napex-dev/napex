// Running a batch job in a test: start, one execute for the scope, finish, and the rows and error events that go with them (cases tests/Tst_Batch, tests/Tst_BatchErrorEvent).

import { ApexException, NotImplementedError, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import type { JobProgress } from './async-jobs.ts';
import { raiseBatchError, type BatchPhase } from './batch-error-event.ts';

/** The request every job of the run reports. */
export const REQUEST_ID = 'TID:0000000000000000001';

const BATCH_IN_TEST =
  'No more than one executeBatch can be called from within a test method.  Please make sure the iterable returned from your start method matches the batch size, resulting in one executeBatch invocation.';

/** The records a batch's start() gave: a QueryLocator's rows, or an Iterable's elements. */
export function batchItems(ctx: NativeContext, start: Value): { items: Value[]; list: Value } {
  if (start === null) throw new NotImplementedError('a batch whose start() returns null', ctx.loc);
  const rows = start.t === 'Ref' && start.v.type.name === 'Database.QueryLocator' ? (start.v.native as { rows: Value }).rows : start;
  if (rows?.t !== 'Ref' || rows.v.type.name !== 'List') throw new NotImplementedError('a batch whose start() returns an Iterable that is not a List', ctx.loc);
  const items: Value[] = [];
  const it = ctx.call(rows, 'iterator', []);
  while ((ctx.call(it!, 'hasNext', []) as { v: boolean }).v) items.push(ctx.call(it!, 'next', []));
  return { items, list: rows };
}

export function runBatch(ctx: NativeContext, job: Value, size: number, id: Value, setStatus: (progress: JobProgress) => void): void {
  setStatus({ status: 'Processing' });
  const bctx = ctx.newObject({ name: 'Database.BatchableContext', args: [] }, { id });
  // Without Database.Stateful each call gets the job as it was enqueued (serialized once, read back per call).
  const stateful = ctx.instanceOf(job, 'Database.Stateful');
  const instance = () => (stateful ? job : ctx.copy(job));
  const batch = { id, requestId: REQUEST_ID };
  // A batch that raises platform events publishes a BatchApexErrorEvent for what throws, and the exception goes on.
  const raising = <T>(phase: BatchPhase, scope: Value[] | undefined, run: () => T): T => {
    try {
      return run();
    } catch (err) {
      if (err instanceof ApexException) raiseBatchError(ctx, job, batch, phase, err, scope);
      throw err;
    }
  };
  const { items, list } = batchItems(ctx, raising('START', undefined, () => ctx.call(instance()!, 'start', [bctx])));
  // In a test the org runs one execute at most (case tests/Tst_Batch); no Apex frame: "External entry point".
  if (items.length > size) throw new ApexException('System.UnexpectedException', BATCH_IN_TEST, null);
  // An empty batch has no scope: its row goes Queued 0/0 to Completed 0/0 and finish() runs (case tests/Tst_B4_BatchRowEdges).
  // A scope that throws leaves the row Processing 0/1 and finish() never runs: the error reaches the test.
  if (!items.length) setStatus({ status: 'Completed', items: { processed: 0, total: 0 } });
  else {
    const scope = ctx.construct((list as { v: ApexObject }).v.type, []);
    for (const x of items) ctx.call(scope, 'add', [x]);
    setStatus({ status: 'Processing', items: { processed: 0, total: 1 } });
    raising('EXECUTE', items, () => ctx.call(instance()!, 'execute', [bctx, scope]));
    // finish() already sees the job Completed, all its scopes processed (case tests/Tst_B3_AsyncJobRows batchRow).
    setStatus({ status: 'Completed', items: { processed: 1, total: 1 } });
  }
  raising('FINISH', undefined, () => ctx.call(instance()!, 'finish', [bctx]));
}
