// A call of a @future method: it waits in the queue with copies of its arguments (cases tests/Tst_Future).

import { ApexException, string, type FutureCall } from '@napex/apex-model';
import { countAsyncCall, undoPoint } from '../records/index.ts';
import type { Job, JobHost } from './job-host.ts';
import { jobRecord } from './job-rows.ts';
import { enqueue, inJob } from './queue.ts';

export function callFuture(host: JobHost, { className, method, params, args, callout, run: invoke }: FutureCall): void {
  const { run } = host;
  if (run.jobs.running === 'future' || run.jobs.running === 'batch') {
    throw new ApexException('System.AsyncException', `Future method cannot be called from a future or batch method: ${className}.${method}(${params})`);
  }
  countAsyncCall(run, true, host.loc);
  const copies = args.map((a) => host.copy(a));
  const row = run.host.runningLive() ? jobRecord(run, string(run.store.records.mint('707')), className, 'Future', undefined, undefined, method) : undefined;
  const failed: Job['failed'] = row && ((at, error) => row(at.run, { status: 'Failed', error }));
  enqueue(host, {
    kind: 'future',
    name: `${className}.${method}`,
    run: (at) =>
      inJob(at.run, () => {
        const point = undoPoint(at.run);
        try {
          invoke(copies);
        } catch (err) {
          if (err instanceof ApexException) point.rollBack();
          throw err;
        }
        row?.(at.run, { status: 'Completed' });
      }, callout ? null : 'undeclared'),
    ...(failed && { failed }),
  });
}
