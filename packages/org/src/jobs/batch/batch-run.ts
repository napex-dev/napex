// Running a batch job in a test: start, one execute for the scope, finish, and the rows and error events that go with them (cases tests/Tst_Batch, tests/Tst_BatchErrorEvent).

import { ApexException, NotImplementedError, type Value } from '@napex/apex-model';
import type { JobHost } from '../job-host.ts';
import type { JobRow } from '../job-rows.ts';
import { raiseBatchError, type BatchPhase } from './batch-error-event.ts';

export const REQUEST_ID = 'TID:0000000000000000001';

const BATCH_IN_TEST =
  'No more than one executeBatch can be called from within a test method.  Please make sure the iterable returned from your start method matches the batch size, resulting in one executeBatch invocation.';

export function batchItems(host: JobHost, start: Value): { items: Value[]; list: Value } {
  if (start === null) throw new NotImplementedError('a batch whose start() returns null', host.loc);
  const rows = start.t === 'Ref' && start.v.type.name === 'Database.QueryLocator' ? (start.v.native as { rows: Value }).rows : start;
  if (rows?.t !== 'Ref' || rows.v.type.name !== 'List') throw new NotImplementedError('a batch whose start() returns an Iterable that is not a List', host.loc);
  const items: Value[] = [];
  const it = host.call(rows, 'iterator', []);
  while ((host.call(it!, 'hasNext', []) as { v: boolean }).v) items.push(host.call(it!, 'next', []));
  return { items, list: rows };
}

export function runBatch(host: JobHost, job: Value, size: number, id: Value, row: JobRow): void {
  const setStatus = (progress: Parameters<JobRow>[1]) => row(host.run, progress);
  setStatus({ status: 'Processing' });
  const bctx = host.newObject('Database.BatchableContext', { id });
  const stateful = host.instanceOf(job, 'Database.Stateful');
  const instance = () => (stateful ? job : host.copy(job));
  const batch = { id, requestId: REQUEST_ID };
  const raising = <T>(phase: BatchPhase, scope: Value[] | undefined, run: () => T): T => {
    try {
      return run();
    } catch (err) {
      if (err instanceof ApexException) raiseBatchError(host, job, batch, phase, err, scope);
      throw err;
    }
  };
  const { items, list } = batchItems(host, raising('START', undefined, () => host.call(instance()!, 'start', [bctx])));
  if (items.length > size) throw new ApexException('System.UnexpectedException', BATCH_IN_TEST, null);
  if (!items.length) setStatus({ status: 'Completed', items: { processed: 0, total: 0 } });
  else {
    const scope = host.emptyListLike(list);
    for (const x of items) host.call(scope, 'add', [x]);
    setStatus({ status: 'Processing', items: { processed: 0, total: 1 } });
    raising('EXECUTE', items, () => host.call(instance()!, 'execute', [bctx, scope]));
    setStatus({ status: 'Completed', items: { processed: 1, total: 1 } });
  }
  raising('FINISH', undefined, () => host.call(instance()!, 'finish', [bctx]));
}
