// The limit contexts of a run: each job, batch transaction, finalizer and event delivery counts afresh, and they differ in their maximums and whether they may call out (cases tests/Tst_JobCounts, Tst_JobCarry, Tst_JobCarryMore, Tst_JobCalloutLimits, Tst_FutureLimits, Tst_LimitsAsync, Tst_SvEventLimits).

import type { AsyncKind } from '@napex/apex-model';
import { MAX_CALLOUTS } from './callouts.ts';
import { freshCounts } from './org-run.ts';
import type { OrgRun, Refusal } from './run-state.ts';

type ContextKind = AsyncKind | 'event';

interface Context {
  readonly maximums: 'sync' | 'async';
  readonly refusal?: Refusal;
  readonly limitWhenRefused?: number;
}

const CONTEXTS: Record<ContextKind, Context> = {
  queueable: { maximums: 'async', limitWhenRefused: 0 },
  future: { maximums: 'async' },
  batch: { maximums: 'async', limitWhenRefused: 0 },
  scheduled: { maximums: 'sync', refusal: 'scheduled' },
  event: { maximums: 'sync', refusal: 'trigger' },
};

const freshStacks = ({ email, jobs }: OrgRun): number[][] => [email.counts, jobs.queueableJobs];

function openCallouts({ callouts }: OrgRun, opened: Partial<OrgRun['callouts']>): () => void {
  const { counts, limit, pendingDml, savepoint, refusal } = callouts;
  Object.assign(callouts, opened);
  return () => void Object.assign(callouts, { counts, limit, pendingDml: pendingDml || callouts.pendingDml, savepoint: savepoint || callouts.savepoint, refusal });
}

function openContext(run: OrgRun, sync: boolean, opened: Partial<OrgRun['callouts']>): () => void {
  const { limits } = run;
  const stacks = freshStacks(run);
  limits.jobs.push({ ...freshCounts(), sync });
  for (const stack of stacks) stack.push(0);
  limits.lastResult = undefined;
  const closeCallouts = openCallouts(run, { counts: [0], ...opened });
  return () => {
    closeCallouts();
    limits.lastResult = undefined;
    for (const stack of stacks) stack.pop();
    limits.jobs.pop();
  };
}

function within<T>(close: () => void, work: () => T): T {
  try {
    return work();
  } finally {
    close();
  }
}

export const commitWork = ({ callouts }: OrgRun): void => void Object.assign(callouts, { pendingDml: false, savepoint: false });

export function inBatchTransaction<T>(run: OrgRun, work: () => T): T {
  commitWork(run);
  return within(openContext(run, false, {}), work);
}

export const inFinalizerContext = <T>(run: OrgRun, work: () => T): T => within(openContext(run, false, { limit: MAX_CALLOUTS, refusal: null }), work);

export function inLimitContext<T>(run: OrgRun, kind: ContextKind, work: () => T, refusal: Refusal | null = CONTEXTS[kind].refusal ?? null): T {
  const { maximums, limitWhenRefused = MAX_CALLOUTS } = CONTEXTS[kind];
  return within(openContext(run, maximums === 'sync', { limit: refusal ? limitWhenRefused : MAX_CALLOUTS, pendingDml: false, savepoint: false, refusal }), work);
}

const testStacks = (run: OrgRun): number[][] => [run.callouts.counts, ...freshStacks(run)];

export function openTestContext(run: OrgRun): void {
  run.limits.lastResult = undefined;
  run.limits.contexts.push(freshCounts());
  for (const stack of testStacks(run)) stack.push(0);
  commitWork(run);
}

export function closeTestContext(run: OrgRun): void {
  run.limits.lastResult = undefined;
  for (const stack of [run.limits.contexts, ...testStacks(run)]) if (stack.length > 1) stack.pop();
  commitWork(run);
}
