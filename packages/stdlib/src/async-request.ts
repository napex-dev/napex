// Request.getCurrent(): the id of the running request, and the quiddity that says what kind of transaction it is (case tests/Tst_Finalizer requestInJobs).

import { NotImplementedError, string, type NativeContext, type Registry } from '@napex/plugin-api';
import { REQUEST_ID } from './batch-run.ts';

/**
 * A live org's quiddity, by the Quiddity enum's descriptions: a call from a component is an Aura one, a future and a
 * Queueable name their own. A batch has BATCH_APEX and BATCH_CHUNK_SERIAL to choose from: a Gap. Not recorded.
 */
function liveQuiddity(ctx: NativeContext): string {
  const kind = ctx.asyncKind();
  if (kind === 'batch') throw new NotImplementedError('Request.getQuiddity() in a batch job', ctx.loc);
  if (kind === null) ctx.warn("Request.getQuiddity() answers AURA for a call from a component, which is not recorded");
  return kind === null ? 'AURA' : kind === 'future' ? 'FUTURE' : 'QUEUEABLE';
}

/** One request id per run; in a test the quiddity is RUNTEST_SYNC, also in jobs and finalizers. */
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
          if (ctx.runningLive?.()) return ctx.enumValue('Quiddity', liveQuiddity(ctx));
          throw new NotImplementedError('Request.getQuiddity() outside a test', ctx.loc);
        },
      },
    },
  });
}
