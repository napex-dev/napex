import { describe, expect, it } from 'vitest';
import { callOut, calloutsMade, closeTestContext, countAsyncCall, countDml, countOf, countQueueable, createOrgRun, emailInvocations, inBatchTransaction, inFinalizerContext, inLimitContext, markDml, maximumOf, openTestContext, type OrgRun, queueableJobsAdded } from '../index.ts';
import { fakeOrgHost } from '../../../test/org-host.ts';

const loc = { file: 'T.cls', line: 1, col: 1 };

const counted = (run: OrgRun) => ({ dml: countOf(run, 'dmlStatements'), callouts: calloutsMade(run), email: emailInvocations(run), queueables: queueableJobsAdded(run) });

function use(run: OrgRun): void {
  callOut(run, loc);
  countDml(run, 1, loc);
  countQueueable(run);
  run.email.counts[run.email.counts.length - 1]!++;
}

function usedRun(): OrgRun {
  const run = createOrgRun(fakeOrgHost());
  use(run);
  return run;
}

const USED = { dml: 1, callouts: 1, email: 1, queueables: 1 };

describe('a limit context', () => {
  it.each([
    { kind: 'queueable', queries: 200 },
    { kind: 'future', queries: 200 },
    { kind: 'batch', queries: 200 },
    { kind: 'scheduled', queries: 100 },
    { kind: 'event', queries: 100 },
  ] as const)('of a $kind counts everything afresh', ({ kind, queries }) => {
    const run = usedRun();
    inLimitContext(run, kind, () => {
      expect(counted(run)).toEqual({ dml: 0, callouts: 0, email: 0, queueables: 0 });
      expect(maximumOf(run, 'queries')).toBe(queries);
    });
    expect(counted(run)).toEqual(USED);
  });

  it('of an event delivery refuses a callout, as a trigger does', () => {
    const run = usedRun();
    inLimitContext(run, 'event', () => expect(() => callOut(run, loc)).toThrow('Callout from triggers are currently not supported.'));
  });

  it('of a batch transaction counts everything afresh and leaves nothing pending', () => {
    const run = usedRun();
    markDml(run);
    run.callouts.savepoint = true;
    inBatchTransaction(run, () => {
      expect(counted(run)).toEqual({ dml: 0, callouts: 0, email: 0, queueables: 0 });
      callOut(run, loc);
    });
    expect(counted(run)).toEqual(USED);
    expect(() => callOut(run, loc)).not.toThrow();
  });

  it.each(['queueable', 'future', 'batch', 'scheduled', 'event'] as const)('of a %s leaves what it wrote pending', (kind) => {
    const run = createOrgRun(fakeOrgHost());
    inLimitContext(run, kind, () => markDml(run));
    expect(() => callOut(run, loc)).toThrow('You have uncommitted work pending');
  });

  it('of a batch leaves only what its last transaction wrote pending', () => {
    const pendingAfter = (writes: boolean[]) => {
      const run = createOrgRun(fakeOrgHost());
      inLimitContext(run, 'batch', () => writes.forEach((write) => inBatchTransaction(run, () => void (write && markDml(run)))));
      return run.callouts.pendingDml;
    };
    expect(pendingAfter([true, false])).toBe(false);
    expect(pendingAfter([false, true])).toBe(true);
  });

  it('of a finalizer leaves what it wrote pending, beside what its job did', () => {
    const pendingAfter = (job: boolean, finalizer: boolean) => {
      const run = createOrgRun(fakeOrgHost());
      inLimitContext(run, 'queueable', () => {
        if (job) markDml(run);
        inFinalizerContext(run, () => void (finalizer && markDml(run)));
      });
      return run.callouts.pendingDml;
    };
    expect([pendingAfter(false, false), pendingAfter(true, false), pendingAfter(false, true)]).toEqual([false, true, true]);
  });

  it('of a finalizer counts everything afresh and keeps what is pending', () => {
    const run = usedRun();
    inLimitContext(run, 'queueable', () => {
      use(run);
      inFinalizerContext(run, () => {
        expect(counted(run)).toEqual({ dml: 0, callouts: 0, email: 0, queueables: 0 });
        expect(maximumOf(run, 'queries')).toBe(200);
      });
      markDml(run);
      inFinalizerContext(run, () => expect(() => callOut(run, loc)).toThrow('You have uncommitted work pending'));
    });
  });

  it('of a finalizer takes a second async call past its limit of 1, and no third', () => {
    const run = createOrgRun(fakeOrgHost());
    run.jobs.current = { id: null as never, depth: 1, max: null, finalizer: null, inFinalizer: true };
    inFinalizerContext(run, () => {
      countAsyncCall(run, false, loc);
      countAsyncCall(run, false, loc);
      expect([countOf(run, 'asyncCalls'), maximumOf(run, 'asyncCalls')]).toEqual([2, 1]);
      expect(() => countAsyncCall(run, false, loc)).toThrow('going over the async calls limit (3 of 1)');
    });
  });

  it('of Test.startTest counts everything afresh until Test.stopTest', () => {
    const run = usedRun();
    openTestContext(run);
    expect(counted(run)).toEqual({ dml: 0, callouts: 0, email: 0, queueables: 0 });
    use(run);
    closeTestContext(run);
    expect(counted(run)).toEqual(USED);
  });

  it('of a job gives back the counts and the pending DML it found, also when the job throws', () => {
    const run = usedRun();
    markDml(run);
    const job = () =>
      inLimitContext(run, 'future', () => {
        use(run);
        throw new Error('job threw');
      });
    expect(job).toThrow('job threw');
    expect(counted(run)).toEqual(USED);
    expect(() => callOut(run, loc)).toThrow('You have uncommitted work pending');
  });

  it('of a test leaves no pending DML at either end', () => {
    const run = usedRun();
    markDml(run);
    openTestContext(run);
    callOut(run, loc);
    markDml(run);
    closeTestContext(run);
    callOut(run, loc);
    expect(calloutsMade(run)).toBe(2);
  });
});
