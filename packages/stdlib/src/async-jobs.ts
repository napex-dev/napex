// AsyncApexJob, CronTrigger and CronJobDetail rows for the run's own jobs (docs/explanation/design/project.md, docs/explanation/design/tests.md; cases tests/Tst_Finalizer, tests/Tst_B3_AsyncJobRows).

import { orgStore } from './org-store.ts';
import { nextFireTime } from './cron.ts';
import { runningTimeZone, runningUserId } from './userinfo.ts';
import { ApexException, NotImplementedError, datetimeValue, integer, nowMs, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

type Fields = Map<string, { name: string; value: Value }>;

/** What a job's row shows as it runs. */
export interface JobProgress {
  status: string;
  /** Batch: the scopes the job has (TotalJobItems) and has run (JobItemsProcessed). */
  items?: { processed: number; total: number };
  /** Batch: the scopes that failed (NumberOfErrors). */
  errors?: number;
}

/**
 * The AsyncApexJob row of a job (cases tests/Tst_Finalizer asyncApexJob, tests/Tst_B3_AsyncJobRows batchRow):
 * Queued, Processing, Completed. A failed job stays Processing in a test run; a live org marks it Failed (not recorded). Returns the update.
 */
export function jobRecord(ctx: NativeContext, id: Value, job: Value | string, jobType: 'Queueable' | 'BatchApex' | 'BatchApexWorker' | 'ScheduledApex' | 'Future', parentJobId?: string, cronTriggerId?: string, methodName?: string): (progress: JobProgress) => void {
  const describe = ctx.sobject('AsyncApexJob');
  const classDescribe = ctx.sobject('ApexClass');
  // Without them in the mirror no code can query the row.
  if (!describe || !classDescribe) return () => {};
  const className = (typeof job === 'string' ? job : (job as { v: ApexObject }).v.type.name).split('.')[0] ?? '';
  // The org names the outer class of a job class.
  let classId: string | undefined;
  for (const r of orgStore(ctx).records.rowsOf(classDescribe)) if ((r.fields.get('name')?.value as { v: string } | null)?.v === className) classId = r.id;
  if (!classId) {
    classId = mintId(ctx, '01p');
    orgStore(ctx).records.insert(classDescribe, fieldsOf([['Id', string(classId)], ['Name', string(className)]]), { id: classId, asIs: true });
  }
  const key = (id as { v: string }).v;
  const set = ({ status, items, errors }: JobProgress) => {
    const records = orgStore(ctx).records;
    const change = (fields: Fields) => {
      const put = (name: string, value: Value) => fields.set(name.toLowerCase(), { name, value });
      put('Status', string(status));
      if (items) {
        put('JobItemsProcessed', integer(items.processed));
        put('TotalJobItems', integer(items.total));
      }
      if (errors !== undefined) put('NumberOfErrors', integer(errors));
      if (status === 'Completed') put('CompletedDate', datetimeValue(nowMs()));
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
      ['CreatedById', string(runningUserId(ctx))],
    ]);
    if (parentJobId) fields.set('parentjobid', { name: 'ParentJobId', value: string(parentJobId) });
    if (cronTriggerId) fields.set('crontriggerid', { name: 'CronTriggerId', value: string(cronTriggerId) });
    if (methodName) fields.set('methodname', { name: 'MethodName', value: string(methodName) });
    change(fields);
    records.insert(describe, fields, { id: key, asIs: true });
  };
  set({ status: 'Queued' });
  return set;
}

/**
 * A future method's row in a live org, where a component may poll it: a test run makes none (docs/explanation/design/tests.md). Returns
 * what sets its outcome, or nothing outside a live org. Not recorded.
 */
export function futureRecord(ctx: NativeContext, className: string, method: string): ((status: 'Completed' | 'Failed') => void) | undefined {
  if (!ctx.runningLive?.()) return undefined;
  const set = jobRecord(ctx, string(mintId(ctx, '707')), className, 'Future', undefined, undefined, method);
  return (status) => set({ status });
}

/** A row's fields from name-value pairs. */
function fieldsOf(values: [string, Value][]): Fields {
  return new Map(values.map(([n, v]) => [n.toLowerCase(), { name: n, value: v }]));
}

/** A new Id of the key prefix, minted by the run's store so it cannot collide with one DML minted. */
export function mintId(ctx: NativeContext, prefix: string): string {
  return orgStore(ctx).records.mint(prefix);
}

/** CronJobDetail JobType of a scheduled Apex job (case tests/Tst_B3_AsyncJobRows scheduleRow). */
const SCHEDULED_APEX = '7';

/**
 * The CronTrigger row, and its CronJobDetail, of System.schedule. The state is WAITING: a scheduled job never runs in a test.
 * An expression whose next fire time is not recorded is a gap.
 */
export function cronRecord(ctx: NativeContext, id: Value, name: string, cron: string): void {
  const trigger = ctx.sobject('CronTrigger');
  const detail = ctx.sobject('CronJobDetail');
  if (!trigger || !detail) return;
  const next = nextFireTime(cron, nowMs(), runningTimeZone(ctx));
  // A year already past (case tests/Tst_CronYear pastYear): the org refuses the schedule.
  if (next === null && /^\S+\s+\S+\s+\S+\s+\S+\s+\S+\s+\S+\s+\d{4}$/.test(cron.trim())) {
    throw new ApexException('System.AsyncException', "Based on configured schedule, the given trigger 'SCHEDULED_APEX_JOB_TYPE.000000000000000' will never fire.");
  }
  if (next === null) throw new NotImplementedError(`the next fire time of the cron expression '${cron}'`, ctx.loc);
  const records = orgStore(ctx).records;
  const detailId = mintId(ctx, '08a');
  records.insert(detail, fieldsOf([['Id', string(detailId)], ['Name', string(name)], ['JobType', string(SCHEDULED_APEX)]]), { id: detailId, asIs: true });
  records.insert(trigger, fieldsOf([
    ['Id', id],
    ['CronJobDetailId', string(detailId)],
    ['CronExpression', string(cron)],
    ['State', string('WAITING')],
    ['TimesTriggered', integer(0)],
    ['NextFireTime', datetimeValue(next)],
    // The user who schedules the job (case tests/Tst_CronCreatedBy).
    ['OwnerId', string(runningUserId(ctx))],
    ['CreatedById', string(runningUserId(ctx))],
    ['CreatedDate', datetimeValue(nowMs())],
    ['LastModifiedById', string(runningUserId(ctx))],
  ]), { id: (id as { v: string }).v, asIs: true });
}
