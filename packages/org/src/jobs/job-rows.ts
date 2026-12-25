// AsyncApexJob, CronTrigger and CronJobDetail rows for the run's own jobs (docs/explanation/design/project.md, docs/explanation/design/tests.md; cases tests/Tst_Finalizer, tests/Tst_B3_AsyncJobRows).

import { runningTimeZone, runningUserId, type OrgRun } from '../records/index.ts';
import { nextFireTime } from './cron.ts';
import { ApexException, NotImplementedError, datetimeValue, integer, nowMs, string, type ApexObject, type SourceLoc, type Value } from '@napex/apex-model';

type Fields = Map<string, { name: string; value: Value }>;

export interface JobProgress {
  status: string;
  items?: { processed: number; total: number };
  errors?: number;
  error?: string;
  detail?: string;
}

export type JobRow = (run: OrgRun, progress: JobProgress) => void;

export function jobRecord(run: OrgRun, id: Value, job: Value | string, jobType: 'Queueable' | 'BatchApex' | 'BatchApexWorker' | 'ScheduledApex' | 'Future', parentJobId?: string, cronTriggerId?: string, methodName?: string): JobRow {
  const describe = run.host.sobject('AsyncApexJob');
  const classDescribe = run.host.sobject('ApexClass');
  if (!describe || !classDescribe) return () => {};
  const className = (typeof job === 'string' ? job : (job as { v: ApexObject }).v.type.name).split('.')[0] ?? '';
  let classId: string | undefined;
  for (const r of run.store.records.rowsOf(classDescribe)) if ((r.fields.get('name')?.value as { v: string } | null)?.v === className) classId = r.id;
  if (!classId) {
    classId = run.store.records.mint('01p');
    run.store.records.insert(classDescribe, fieldsOf([['Id', string(classId)], ['Name', string(className)]]), { id: classId, asIs: true });
  }
  const key = (id as { v: string }).v;
  const set: JobRow = (now, { status, items, errors, error, detail }) => {
    const records = now.store.records;
    const change = (fields: Fields) => {
      const put = (name: string, value: Value) => fields.set(name.toLowerCase(), { name, value });
      put('Status', string(status));
      if (items) {
        put('JobItemsProcessed', integer(items.processed));
        put('TotalJobItems', integer(items.total));
      }
      if (errors !== undefined) put('NumberOfErrors', integer(errors));
      if (error !== undefined) put('ExtendedStatus', string(`First error: ${error}`));
      if (detail !== undefined) put('ExtendedStatus', string(detail));
      if (status === 'Completed' || error !== undefined) put('CompletedDate', datetimeValue(nowMs()));
    };
    if (records.get(key)) return records.update(key, change, { asIs: true });
    const fields = fieldsOf([
      ['Id', id],
      ['JobType', string(jobType)],
      ['ApexClassId', string(classId!)],
      ['NumberOfErrors', integer(0)],
      ['JobItemsProcessed', integer(0)],
      ['TotalJobItems', integer(0)],
      ['CreatedDate', datetimeValue(nowMs())],
      ['CreatedById', string(runningUserId(now))],
    ]);
    if (parentJobId) fields.set('parentjobid', { name: 'ParentJobId', value: string(parentJobId) });
    if (cronTriggerId) fields.set('crontriggerid', { name: 'CronTriggerId', value: string(cronTriggerId) });
    if (methodName) fields.set('methodname', { name: 'MethodName', value: string(methodName) });
    change(fields);
    records.insert(describe, fields, { id: key, asIs: true });
  };
  set(run, { status: 'Queued' });
  return set;
}

function fieldsOf(values: [string, Value][]): Fields {
  return new Map(values.map(([n, v]) => [n.toLowerCase(), { name: n, value: v }]));
}

const SCHEDULED_APEX = '7';

export function cronRecord(run: OrgRun, loc: SourceLoc, id: Value, name: string, cron: string): void {
  const trigger = run.host.sobject('CronTrigger');
  const detail = run.host.sobject('CronJobDetail');
  if (!trigger || !detail) return;
  const next = nextFireTime(cron, nowMs(), runningTimeZone(run, loc));
  if (next === null && /^\S+\s+\S+\s+\S+\s+\S+\s+\S+\s+\S+\s+\d{4}$/.test(cron.trim())) {
    throw new ApexException('System.AsyncException', "Based on configured schedule, the given trigger 'SCHEDULED_APEX_JOB_TYPE.000000000000000' will never fire.");
  }
  if (next === null) throw new NotImplementedError(`the next fire time of the cron expression '${cron}'`, loc);
  const records = run.store.records;
  const detailId = records.mint('08a');
  records.insert(detail, fieldsOf([['Id', string(detailId)], ['Name', string(name)], ['JobType', string(SCHEDULED_APEX)]]), { id: detailId, asIs: true });
  records.insert(trigger, fieldsOf([
    ['Id', id],
    ['CronJobDetailId', string(detailId)],
    ['CronExpression', string(cron)],
    ['State', string('WAITING')],
    ['TimesTriggered', integer(0)],
    ['NextFireTime', datetimeValue(next)],
    ['OwnerId', string(runningUserId(run))],
    ['CreatedById', string(runningUserId(run))],
    ['CreatedDate', datetimeValue(nowMs())],
    ['LastModifiedById', string(runningUserId(run))],
  ]), { id: (id as { v: string }).v, asIs: true });
}
