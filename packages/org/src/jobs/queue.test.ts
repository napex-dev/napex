import { type AsyncKind, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { createOrgRun, undoPoint } from '../records/index.ts';
import { abortJob, enqueue, enqueueQueueable, jobsAtEnd, runQueued, schedule, startTest, stopTest, type JobHost } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const object = (name: string, keyPrefix: string) => ({ name, keyPrefix, fields: [] }) as unknown as SObjectDescribe;
const objects = new Map([object('AsyncApexJob', '707'), object('ApexClass', '01p'), object('CronTrigger', '08e'), object('CronJobDetail', '08a')].map((d) => [d.name, d]));

const instance = (name: string) => ({ t: 'Ref', v: { type: { name }, fields: new Map() } }) as unknown as Value;

function fakeRunner(throwing: string[] = []) {
  const ran: string[] = [];
  const run = createOrgRun(fakeOrgHost({ objects: [...objects.values()] }));
  const host: JobHost = {
    run,
    loc: { file: 'T.cls', line: 1, col: 1 },
    triggers: { on: () => [] },
    copy: (v) => v,
    instanceOf: () => false,
    newObject: instance,
    emptyListLike: () => instance('List'),
    stackTrace: () => '',
    call: (target, method) => {
      const name = (target as { v: { type: { name: string } } }).v.type.name;
      ran.push(`${name}.${method}`);
      if (throwing.includes(name)) throw new Error(`${name} threw`);
      return null;
    },
    onOwnStack: (_, work) => work(host),
  };
  return { host, run, ran };
}

const queued = ({ run }: ReturnType<typeof fakeRunner>) => run.jobs.queue.map((j) => j.kind);
const put = (host: JobHost, kind: AsyncKind, ran: string[] = []) => enqueue(host, { kind, name: kind, run: () => void ran.push(kind) });
const status = ({ run }: ReturnType<typeof fakeRunner>, id: Value) => (run.store.records.get((id as { v: string }).v)?.fields.get('status')?.value as { v: string } | undefined)?.v;

describe('running the queue', () => {
  it('runs a scheduled job after the others, and the jobs a job queues', () => {
    const { host, run, ran } = fakeRunner();
    put(host, 'scheduled', ran);
    enqueue(host, { kind: 'queueable', name: 'first', run: (at) => void (ran.push(`running ${at.run.jobs.running}`), put(at, 'future', ran)) });
    runQueued(host);
    expect(ran).toEqual(['running queueable', 'future', 'scheduled']);
    expect(run.jobs.running).toBeNull();
  });

  it('runs a Queueable through the runner and completes its row', () => {
    const fake = fakeRunner();
    const id = enqueueQueueable(fake.host, instance('Job'), null, null);
    expect([status(fake, id), fake.ran]).toEqual(['Queued', []]);
    runQueued(fake.host);
    expect([status(fake, id), fake.ran]).toEqual(['Completed', ['Job.execute']]);
  });

  it('at Test.stopTest runs what waits, once', () => {
    const fake = fakeRunner();
    startTest(fake.run);
    enqueueQueueable(fake.host, instance('Job'), null, null);
    stopTest(fake.host);
    runQueued(fake.host);
    expect(fake.ran).toEqual(['Job.execute']);
    expect(() => stopTest(fake.host)).toThrow('Testing already stopped');
  });

  it('runs when a test method ends, and hands a live org its jobs unrun', () => {
    const test = fakeRunner();
    put(test.host, 'future', test.ran);
    expect(jobsAtEnd(test.host, 'test')).toEqual([]);
    expect(test.ran).toEqual(['future']);

    const live = fakeRunner();
    put(live.host, 'batch', live.ran);
    const [job] = jobsAtEnd(live.host, 'live');
    expect([job!.name, live.ran, queued(live)]).toEqual(['batch (Batchable)', [], []]);
    job!.run(live.host);
    expect(live.ran).toEqual(['batch']);
  });
});

describe('aborting (cases tests/Tst_AbortJob, tests/Tst_ScheduleMore)', () => {
  it('leaves an aborted Queueable unrun, its row Aborted', () => {
    const fake = fakeRunner();
    const id = enqueueQueueable(fake.host, instance('Job'), null, null);
    abortJob(fake.run, (id as { v: string }).v);
    runQueued(fake.host);
    expect([status(fake, id), fake.ran]).toEqual(['Aborted', []]);
  });

  it('leaves an aborted scheduled job unrun', () => {
    const fake = fakeRunner();
    const id = schedule(fake.host, 'nightly', '0 0 1 * * ?', instance('Job'));
    abortJob(fake.run, (id as { v: string }).v);
    runQueued(fake.host);
    expect(fake.ran).toEqual([]);
  });
});

describe('undoing jobs (cases tests/Tst_RefusedListJobs, tests/Tst_JobsAfterUndo)', () => {
  it.each(['refuse', 'rollBack'] as const)('%s drops the Queueable, batch and scheduled jobs queued since, not the future ones', (undo) => {
    const fake = fakeRunner();
    put(fake.host, 'queueable');
    const point = undoPoint(fake.run);
    for (const kind of ['queueable', 'future', 'batch', 'scheduled'] as const) put(fake.host, kind);
    point[undo]();
    expect(queued(fake)).toEqual(['queueable', 'future']);
  });

  it('drops them also after a job queued before has run', () => {
    const fake = fakeRunner();
    put(fake.host, 'future');
    const point = undoPoint(fake.run);
    runQueued(fake.host);
    put(fake.host, 'queueable');
    point.rollBack();
    expect(queued(fake)).toEqual([]);
  });

  it('accepts a later job of a dropped schedule name, and aborts it instead of running it', () => {
    const fake = fakeRunner();
    const point = undoPoint(fake.run);
    schedule(fake.host, 'nightly', '0 0 1 * * ?', instance('Job'));
    point.rollBack();
    schedule(fake.host, 'nightly', '0 0 1 * * ?', instance('Job'));
    runQueued(fake.host);
    expect(fake.ran).toEqual([]);
  });

  it('passes on what a job throws', () => {
    const fake = fakeRunner(['Bad']);
    enqueueQueueable(fake.host, instance('Bad'), null, null);
    expect(() => runQueued(fake.host)).toThrow('Bad threw');
  });
});
