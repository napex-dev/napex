// System.abortJob: a scheduled job's CronTrigger row is removed, a queued job's AsyncApexJob row becomes Aborted and the job does not run (cases tests/Tst_AbortJob).

import { ApexException, string } from '@napex/apex-model';
import type { OrgRun } from '../records/index.ts';

export function abortScheduled(run: OrgRun, key: string): void {
  const { records } = run.store;
  const detailId = (records.get(key)?.fields.get('cronjobdetailid')?.value as { v: string } | null | undefined)?.v;
  records.purge(key);
  if (detailId) records.purge(detailId);
  const jobs = run.host.sobject('AsyncApexJob');
  for (const j of jobs ? records.rowsOf(jobs) : []) {
    if ((j.fields.get('crontriggerid')?.value as { v: string } | null | undefined)?.v === key) records.update(j.id, (f) => f.set('status', { name: 'Status', value: string('Aborted') }), { asIs: true });
  }
}

export function abortJob(run: OrgRun, key: string): void {
  const prefix = key.slice(0, 3);
  if (prefix !== '08e' && prefix !== '707') throw new ApexException('System.StringException', 'Only CronTrigger IDs and batch, future, and queueable job IDs are supported.');
  const { records } = run.store;
  const row = records.get(key);
  if (!row || row.deleted) throw new ApexException('System.StringException', 'Job does not exist or is already aborted.');
  if (prefix === '08e') return abortScheduled(run, key);
  records.update(key, (fields) => fields.set('status', { name: 'Status', value: string('Aborted') }), { asIs: true });
  run.jobs.aborted.add(key);
}
