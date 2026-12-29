import { newSObject, string, type AsyncKind, type NativeContext, type Registry, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { nativeContext } from '@napex/apex-model/org-kit';
import { abortJob, enqueue, schedule, type JobHost } from '@napex/org/jobs';
import { claimSignature, countAsyncCall, countDml, countPublishImmediate, countQuery, countQueueable, countSosl, jobAborted, markDml, undoPoint } from '@napex/org/records';
import { orgRun } from './index.ts';
import { defineLimits } from '../system/limits-class.ts';
import { enqueueEvent, queuedEvents, mixedDmlError } from '@napex/org/saving';

const transaction = (ctx: NativeContext) => ({ runAs: orgRun(ctx).user.runAs, job: null, firstDml: orgRun(ctx).saves.firstDml });
const widget = { name: 'Widget__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string' }] } as unknown as SObjectDescribe;
const cron = (name: string, keyPrefix: string) => ({ name, keyPrefix, fields: [] }) as unknown as SObjectDescribe;
const crons = new Map([cron('CronTrigger', '08e'), cron('CronJobDetail', '08a')].map((d) => [d.name, d]));
const role = { name: 'UserRole', keyPrefix: '00E', fields: [] } as unknown as SObjectDescribe;

type Limit = (ctx: NativeContext, args: Value[]) => { v: number };
const limits = new Map<string, Limit>();
const registry = { defineClass: (_: string, def: { statics?: Record<string, { impl: Limit }> }) => Object.entries(def.statics ?? {}).forEach(([k, v]) => limits.set(k, v.impl)), defineHeapLimit() {} } as unknown as Registry;
defineLimits(registry);
const limit = (ctx: NativeContext, name: string) => limits.get(name)!(ctx, []).v;

function fakeContext() {
  const ctx = nativeContext({
    objects: [widget],
    sobject: (name) => crons.get(name),
    user: () => ({ timeZone: 'GMT', locale: 'en_US' }),
    program: { copy: (value) => value },
  });
  const run = orgRun(ctx);
  const host = Object.assign(Object.create(ctx), { run, copy: (value: Value) => value }) as unknown as JobHost;
  return { ctx, host, queued: () => run.jobs.queue.map((j) => j.kind) };
}

type Fake = ReturnType<typeof fakeContext>;

const queue = ({ host }: Fake, kind: AsyncKind) => enqueue(host, { kind, name: kind, run: () => undefined });

const job = { t: 'Ref', v: { type: { name: 'Job' } } } as unknown as Value;

function scheduleNightly({ host }: Fake): string {
  try {
    schedule(host, 'nightly', '0 0 1 * * ?', job);
    return 'scheduled';
  } catch {
    return 'already scheduled';
  }
}

const queueableId = string('707000000000001AAA');

function abort({ ctx }: Fake): void {
  const jobs = { ...widget, name: 'AsyncApexJob', keyPrefix: '707' };
  orgRun(ctx).store.records.insert(jobs, new Map([['id', { name: 'Id', value: queueableId }]]), { id: '707000000000001AAA', asIs: true });
  abortJob(orgRun(ctx), '707000000000001AAA');
}

function publish({ ctx }: Fake, immediate: boolean): void {
  const describe = { name: immediate ? 'Imm__e' : 'Event__e', keyPrefix: 'e00', fields: [] } as unknown as SObjectDescribe;
  const event = newSObject(describe);
  if (immediate) countPublishImmediate(orgRun(ctx), 1, ctx.loc);
  else countDml(orgRun(ctx), 1, ctx.loc);
  enqueueEvent(orgRun(ctx), event, 1, null);
}

const states: { state: string; change: (f: Fake) => void; read: (f: Fake) => unknown; made: unknown; refused: unknown; rolledBack: unknown }[] = [
  {
    state: 'records',
    change: ({ ctx }) => void orgRun(ctx).store.records.insert(widget, new Map([['name', { name: 'Name', value: string('a') }]])),
    read: ({ ctx }) => orgRun(ctx).store.records.rowsOf(widget).length,
    made: 1,
    refused: 0,
    rolledBack: 0,
  },
  { state: 'scheduled job names', change: (f) => void scheduleNightly(f), read: scheduleNightly, made: 'already scheduled', refused: 'scheduled', rolledBack: 'scheduled' },
  {
    state: 'savepoints set since',
    change: ({ ctx }) => void orgRun(ctx).savepoints.push(orgRun(ctx).store.records.mark()),
    read: ({ ctx }) => orgRun(ctx).savepoints.length,
    made: 1,
    refused: 0,
    rolledBack: 1,
  },
  {
    state: 'field history held until commit',
    change: ({ ctx }) => void orgRun(ctx).heldHistory.push({ history: widget, fields: new Map() }),
    read: ({ ctx }) => orgRun(ctx).heldHistory.length,
    made: 1,
    refused: 0,
    rolledBack: 0,
  },
  { state: 'aborted jobs', change: abort, read: ({ ctx }) => jobAborted(orgRun(ctx), queueableId), made: true, refused: false, rolledBack: false },
  { state: 'the Queueable count', change: ({ ctx }) => void countQueueable(orgRun(ctx)), read: ({ ctx }) => orgRun(ctx).jobs.queueableJobs.at(-1), made: 1, refused: 0, rolledBack: 1 },
  {
    state: 'the async counts',
    change: ({ ctx }) => countAsyncCall(orgRun(ctx), true, ctx.loc),
    read: ({ ctx }) => [limit(ctx, 'getAsyncCalls'), limit(ctx, 'getFutureCalls')],
    made: [1, 1],
    refused: [0, 0],
    rolledBack: [1, 1],
  },
  {
    state: 'the DML, query and search counts',
    change: ({ ctx }) => {
      countDml(orgRun(ctx), 2, ctx.loc);
      countQuery(orgRun(ctx), 1, ctx.loc);
      countSosl(orgRun(ctx), ctx.loc);
    },
    read: ({ ctx }) => ['getDmlStatements', 'getDmlRows', 'getQueries', 'getQueryRows', 'getSoslQueries'].map((name) => limit(ctx, name)),
    made: [1, 2, 1, 1, 1],
    refused: [0, 0, 0, 0, 0],
    rolledBack: [1, 2, 1, 1, 1],
  },
  { state: 'a published after-commit event', change: (f) => publish(f, false), read: ({ ctx }) => [queuedEvents(orgRun(ctx)).length, limit(ctx, 'getDmlStatements')], made: [1, 1], refused: [1, 0], rolledBack: [1, 1] },
  { state: 'an immediately published event', change: (f) => publish(f, true), read: ({ ctx }) => [queuedEvents(orgRun(ctx)).length, limit(ctx, 'getPublishImmediateDML')], made: [1, 1], refused: [1, 0], rolledBack: [1, 1] },
  { state: 'duplicate signatures', change: ({ ctx }) => void claimSignature(orgRun(ctx), 'a'), read: ({ ctx }) => !claimSignature(orgRun(ctx), 'a'), made: true, refused: true, rolledBack: true },
  {
    state: 'the first DML, for mixed DML',
    change: ({ ctx }) => void mixedDmlError(transaction(ctx), [newSObject(widget)]),
    read: ({ ctx }) => mixedDmlError(transaction(ctx), [newSObject(role)]) !== null,
    made: true,
    refused: true,
    rolledBack: true,
  },
  { state: 'DML pending for callouts', change: ({ ctx }) => markDml(orgRun(ctx)), read: ({ ctx }) => orgRun(ctx).callouts.pendingDml, made: true, refused: true, rolledBack: false },
];

const outcomes = [
  { outcome: 'refuse', expected: 'refused' },
  { outcome: 'rollBack', expected: 'rolledBack' },
] as const;

describe.each(outcomes)('what $outcome() does to each state', ({ outcome, expected }) => {
  it.each(states)('$state', (row) => {
    const after = fakeContext();
    const point = undoPoint(orgRun(after.ctx));
    row.change(after);
    point[outcome]();
    expect(row.read(after)).toEqual(row[expected]);

    const kept = fakeContext();
    undoPoint(orgRun(kept.ctx));
    row.change(kept);
    expect(row.read(kept)).toEqual(row.made);
  });
});

describe('what was there when the point was taken stays', () => {
  it('rollBack() keeps DML that was pending then', () => {
    const fake = fakeContext();
    markDml(orgRun(fake.ctx));
    const point = undoPoint(orgRun(fake.ctx));
    point.rollBack();
    expect(orgRun(fake.ctx).callouts.pendingDml).toBe(true);
  });

  it('refuse() keeps the Queueable and its count', () => {
    const fake = fakeContext();
    queue(fake, 'queueable');
    countQueueable(orgRun(fake.ctx));
    const point = undoPoint(orgRun(fake.ctx));
    point.refuse();
    expect(fake.queued()).toEqual(['queueable']);
    expect(orgRun(fake.ctx).jobs.queueableJobs.at(-1)).toBe(1);
  });
});
