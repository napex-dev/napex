// Database.executeBatch, the query locator a batch starts with, and the contexts a job is handed.

import { NotImplementedError, type Registry, type Value } from '@napex/apex-model';
import { jobHost } from '../apex-host/index.ts';
import { immutableCopy } from '@napex/apex-values';
import { executeBatch } from '@napex/org/jobs';

export const contextId = (self: Value): Value => (self as { v: { native: { id: Value } } }).v.native.id;

export function defineBatchJobs(r: Registry): void {
  r.defineClass('Database', {
    statics: {
      executeBatch: [
        { params: ['Database.Batchable'], returns: 'Id', impl: (ctx, [job]) => executeBatch(jobHost(ctx), job ?? null, 200) },
        {
          params: ['Database.Batchable', 'Integer'],
          returns: 'Id',
          impl: (ctx, [job, size]) => {
            if (size?.t !== 'Integer') throw new NotImplementedError('Database.executeBatch with a null batch size', ctx.loc);
            return executeBatch(jobHost(ctx), job ?? null, size.v);
          },
        },
      ],
    },
  });

  for (const name of ['Batchable', 'Stateful', 'AllowsCallouts', 'RaisesPlatformEvents']) r.defineClass(name, { namespace: 'Database' });
  r.defineClass('BatchableContext', {
    namespace: 'Database',
    copy: immutableCopy,
    instance: {
      getJobId: { params: [], returns: 'Id', impl: (_, self) => contextId(self) },
      getChildJobId: { params: [], returns: 'Id', impl: () => null },
    },
  });
}
