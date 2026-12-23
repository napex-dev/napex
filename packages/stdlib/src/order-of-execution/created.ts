// Order of execution, records a plan creates: a platform-created record is saved through the save entry with a plan of its own, one level deeper than the save that makes it (docs/explanation/design/saves.md).

import { NotImplementedError, type NativeContext, type Value } from '@napex/plugin-api';
import { countDml } from '../limits.ts';
import type { OrgStore } from '../org-store.ts';
import type { saveAttempts } from './attempts.ts';
import { createdPlanFor } from './choose-plan.ts';
import { nested } from './once-per-call.ts';
import { record } from './rows.ts';
import type { RowResult } from './types.ts';

/** The fields of a record a phase creates, by lowercase name. For an update, the Id and the fields it changes. */
export type CreatedFields = Map<string, { name: string; value: Value }>;

/**
 * Saves the records `by` creates in its `object`, each as a row of one save attempt that is not all or none, with the plan
 * the platform layer names for it (`createdPlanFor`: no plan, or no plan probe, is a Gap). The save is nested (the trigger depth
 * counts it), runs its own triggers and checks, and counts as DML only when the plan's entry says so. It sits inside the
 * attempt of the save that made it, so a rollback of that attempt undoes it. A refused row has its errors in its result: the caller decides what that means.
 */
export function saveCreated(
  ctx: NativeContext,
  store: OrgStore,
  now: Value,
  run: typeof saveAttempts,
  by: string,
  object: string,
  kind: 'insert' | 'update',
  records: readonly CreatedFields[],
): RowResult[] {
  const { plan, dml } = createdPlanFor(ctx, by, object, kind);
  const describe = ctx.sobject(object);
  if (!describe) throw new NotImplementedError(`${object}, created by ${by}, is not in the schema`, ctx.loc);
  const rows = records.map((fields) => record(describe, fields));
  const results: RowResult[] = rows.map(() => ({ id: null, errors: [] }));
  if (dml) countDml(ctx, rows.length);
  nested(ctx, () => run(ctx, store, { verb: kind, allOrNone: false, now }, { kind, rows, indices: rows.map((_, i) => i), results }, store.records.mark(), { plan }));
  return results;
}
