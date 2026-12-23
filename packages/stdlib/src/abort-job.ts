// System.abortJob: a scheduled job's CronTrigger row is removed, a queued job's AsyncApexJob row becomes Aborted and the job does not run (cases tests/Tst_AbortJob).

import { ApexException, definePlugin, string, type NativeContext, type Value } from '@napex/plugin-api';
import { forgetScheduledJob } from './async.ts';
import { orgStore } from './org-store.ts';

const ABORTED = {};
const aborted = (ctx: NativeContext): Set<string> => ctx.runState(ABORTED, () => new Set<string>());

/** Whether System.abortJob aborted the job with this Id: it does not run when its turn comes. */
export function jobAborted(ctx: NativeContext, id: Value): boolean {
  if (id?.t !== 'String') return false;
  // In a live org the job runs in a later transaction, where only its row says so.
  if (ctx.runningLive?.() && (orgStore(ctx).records.get(id.v)?.fields.get('status')?.value as { v: string } | null | undefined)?.v === 'Aborted') return true;
  return aborted(ctx).has(id.v);
}

const gone = () => new ApexException('System.StringException', 'Job does not exist or is already aborted.');

export const abortJobPlugin = definePlugin({
  name: 'stdlib/abort-job',
  register(r) {
    r.defineClass('System', {
      statics: {
        abortJob: {
          params: ['String'],
          returns: 'void',
          impl: (ctx, [id]) => {
            if (id === null || id === undefined) throw new ApexException('System.StringException', "jobId expression cannot be 'null'");
            const key = (id as { v: string }).v;
            const prefix = key.slice(0, 3);
            if (prefix !== '08e' && prefix !== '707') throw new ApexException('System.StringException', 'Only CronTrigger IDs and batch, future, and queueable job IDs are supported.');
            const records = orgStore(ctx).records;
            const row = records.get(key);
            if (!row || row.deleted) throw gone();
            if (prefix === '08e') {
              const detailId = (row.fields.get('cronjobdetailid')?.value as { v: string } | null | undefined)?.v;
              const name = detailId ? (records.get(detailId)?.fields.get('name')?.value as { v: string } | null | undefined)?.v : undefined;
              records.purge(key);
              if (detailId) records.purge(detailId);
              // Nor does it run at Test.stopTest (case tests/Tst_ScheduleMore abortedBeforeStopTest).
              aborted(ctx).add(key);
              // The job's own AsyncApexJob row stays, Aborted.
              const jobs = ctx.sobject('AsyncApexJob');
              for (const j of jobs ? records.rowsOf(jobs) : []) {
                if ((j.fields.get('crontriggerid')?.value as { v: string } | null | undefined)?.v === key) records.update(j.id, (f) => f.set('status', { name: 'Status', value: string('Aborted') }), { asIs: true });
              }
              if (name) forgetScheduledJob(ctx, name);
              return;
            }
            records.update(key, (fields) => fields.set('status', { name: 'Status', value: string('Aborted') }), { asIs: true });
            aborted(ctx).add(key);
          },
        },
      },
    });
  },
});
