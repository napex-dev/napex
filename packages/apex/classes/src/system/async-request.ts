// Request.getCurrent(): the id of the running request, and the quiddity that says what kind of transaction it is (case tests/Tst_Finalizer requestInJobs).

import { NotImplementedError, string, type NativeContext, type Registry } from '@napex/apex-model';
import { REQUEST_ID } from '@napex/org/jobs';
import { runningJobKind } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

function liveQuiddity(ctx: NativeContext): string {
  const kind = runningJobKind(orgRun(ctx));
  if (kind === 'batch') throw new NotImplementedError('Request.getQuiddity() in a batch job', ctx.loc);
  if (kind === null) throw new NotImplementedError("Request.getQuiddity() in a component's call", ctx.loc);
  return kind === 'future' ? 'FUTURE' : 'QUEUEABLE';
}

export function defineRequest(r: Registry): void {
  r.defineClass('Request', {
    namespace: 'System',
    statics: { getCurrent: { params: [], returns: 'Request', impl: (ctx) => ctx.newObject({ name: 'Request', args: [] }, {}) } },
    instance: {
      getRequestId: { params: [], returns: 'String', impl: () => string(REQUEST_ID) },
      getQuiddity: {
        params: [],
        returns: 'Quiddity',
        impl: (ctx) => {
          if (ctx.runningTest()) return ctx.enumValue('Quiddity', 'RUNTEST_SYNC');
          if (ctx.runningLive()) return ctx.enumValue('Quiddity', liveQuiddity(ctx));
          throw new NotImplementedError('Request.getQuiddity() outside a test', ctx.loc);
        },
      },
    },
  });
}
