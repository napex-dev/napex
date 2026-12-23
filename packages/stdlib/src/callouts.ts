// What a run knows about callouts: the mock Test.setMock gave, the callouts made, and the DML or
// savepoint that blocks the next one (cases tests/Tst_Http). Shared by http.ts, database.ts and async.ts.

import { ApexException, type NativeContext, type Value } from '@napex/plugin-api';
import { startTestLimits, stopTestLimits } from './limits.ts';

export interface CalloutState {
  /** The HttpCalloutMock of Test.setMock; undefined if none was set, null if it was set to null. */
  mock: Value | undefined;
  /** A live org's named mock class, made at the transaction's first callout (docs/explanation/design/preview.md). */
  liveMock?: () => Value;
  /** Callouts made, per limit context: the method's, then Test.startTest's. */
  counts: number[];
  /** DML since the run began or Test.startTest/stopTest last ran: "uncommitted work pending". */
  pendingDml: boolean;
  /** A savepoint was set since then: "All active Savepoints must be released". */
  savepoint: boolean;
  /** Why the running job may make no callout, or null. */
  refusal: Refusal | null;
}

/** An async job that may not call out. */
export type Refusal = 'undeclared' | 'batch' | 'scheduled';

/** What a callout in such a job throws (cases tests/Tst_FutureCallout, tests/Tst_ScheduleMore callout). */
export function refusedCallout(refusal: Refusal): ApexException {
  // A batch without Database.AllowsCallouts has a callout limit of 0.
  if (refusal === 'batch') return Object.assign(new ApexException('System.LimitException', 'Too many callouts: 1'), { uncatchable: true });
  // A Queueable without Database.AllowsCallouts gets the message of a future without callout=true.
  if (refusal === 'undeclared') return new ApexException('System.CalloutException', 'Callout not allowed from this future method. Please enable callout by annotating the future method. eg: @Future(callout=true)');
  return new ApexException('System.CalloutException', 'Callout from scheduled Apex not supported.');
}

const KEY = {};

export const calloutState = (ctx: NativeContext): CalloutState =>
  ctx.runState<CalloutState>(KEY, () => ({ mock: undefined, counts: [0], pendingDml: false, savepoint: false, refusal: null }));

export const markDml = (ctx: NativeContext): void => void (calloutState(ctx).pendingDml = true);
/** Marks a savepoint as set and returns whether DML was pending then (case tests/Tst_HttpDml). */
export function markSavepoint(ctx: NativeContext): boolean {
  const s = calloutState(ctx);
  s.savepoint = true;
  return s.pendingDml;
}
/** Database.rollback: DML since the savepoint is undone, so only what was pending at the savepoint still is; the savepoint stays active. */
export const rollbackCallouts = (ctx: NativeContext, pendingAtSavepoint: boolean): void => void (calloutState(ctx).pendingDml = pendingAtSavepoint);

/** Runs an async job with callout state of its own: the test's DML, savepoints and counts do not reach it, nor its DML the test after (cases tests/Tst_AsyncIsolation). */
export function inJobCallouts<T>(ctx: NativeContext, run: () => T, refusal: Refusal | null = null): T {
  const s = calloutState(ctx);
  const saved = { counts: s.counts, pendingDml: s.pendingDml, savepoint: s.savepoint, refusal: s.refusal };
  s.refusal = refusal;
  s.counts = [0];
  s.pendingDml = false;
  s.savepoint = false;
  try {
    return run();
  } finally {
    Object.assign(s, saved);
  }
}

/** Test.startTest: limits start over, and neither DML nor savepoints block a callout any more. */
export function startTestCallouts(ctx: NativeContext): void {
  const s = calloutState(ctx);
  s.counts.push(0);
  startTestLimits(ctx);
  s.pendingDml = false;
  s.savepoint = false;
}

/** Test.stopTest: the method's callout count returns; pending DML and savepoints are cleared again. */
export function stopTestCallouts(ctx: NativeContext): void {
  const s = calloutState(ctx);
  if (s.counts.length > 1) s.counts.pop();
  stopTestLimits(ctx);
  s.pendingDml = false;
  s.savepoint = false;
}
