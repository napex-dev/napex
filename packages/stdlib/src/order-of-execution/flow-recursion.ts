// Order of execution, flow recursion: which records' after-save flows have already run in the DML statement being saved, so a nested save of the same record does not run them again (cases dml/190-198).

import type { NativeContext } from '@napex/plugin-api';

const CLAIMED_RUN_STATE = { name: 'AfterSaveFlowsRan' };

/** The records, in the order their after-save flows started, in the outermost save running now. */
const claimedRuns = (ctx: NativeContext): { ids: string[]; seen: Set<string> } => ctx.runState(CLAIMED_RUN_STATE, () => ({ ids: [] as string[], seen: new Set<string>() }));

/**
 * The records among `ids` whose after-save flows have not run yet in this DML statement, marked as run from now on. The org runs a
 * record's after-save flows once for the whole cascade of one statement: the first save of the record that reaches them runs all of
 * them (a flow that updates its own record does not start them again, and neither does a trigger's update that comes first), and
 * a later save of the record in the cascade runs none (cases dml/190, 197). Another statement of the transaction starts afresh (dml/196).
 */
export function claimFlowRuns(ctx: NativeContext, ids: readonly string[]): string[] {
  const { ids: order, seen } = claimedRuns(ctx);
  const fresh = ids.filter((id) => !seen.has(id));
  for (const id of fresh) {
    seen.add(id);
    order.push(id);
  }
  return fresh;
}

/** The mark to give back to `releaseFlowRuns`: how many records have run so far. */
export const flowRunMark = (ctx: NativeContext): number => claimedRuns(ctx).ids.length;

/** Forgets the runs since the mark: a rolled-back attempt did not run its flows, so a new attempt runs them again (case dml/195). */
export function releaseFlowRuns(ctx: NativeContext, mark: number): void {
  const { ids, seen } = claimedRuns(ctx);
  for (const id of ids.splice(mark)) seen.delete(id);
}

/** The outermost save is over: the next statement starts with no record having run its flows. */
export function forgetFlowRuns(ctx: NativeContext): void {
  releaseFlowRuns(ctx, 0);
}
