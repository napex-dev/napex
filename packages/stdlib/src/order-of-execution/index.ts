// Order of execution: the one save entry. A caller passes the verb, the rows, all or none and the options; the module runs the standard plan on them and returns each row's result as plain data (docs/explanation/design/saves.md).

import { ApexException, NotImplementedError, datetimeValue, nowMs, type NativeContext } from '@napex/plugin-api';
import { orgStore } from '../org-store.ts';
import { saveAttempts } from './attempts.ts';
import { eventRefusal } from './event-refusal.ts';
import { checkCall, nested } from './once-per-call.ts';
import { idOf, sobject } from './rows.ts';
import { matchRows } from './upsert-match.ts';
import { dmlException } from './exception.ts';
import { MAX_CHUNKS, chunksOf, groupsOf, kindsOf } from './partition.ts';
import type { RowResult, SaveRequest } from './types.ts';

export { dmlException } from './exception.ts';
export { parentErrors } from './attempts.ts';
export { standardPlan, PHASES, type PhaseName } from './plan.ts';
export { SavePlan, STANDARD, resolve, type CreatedPlans, type Difference, type DifferenceTerms, type ObjectPlans, type PlatformFamily, type PlainVerb } from './save-plan.ts';
export { planFor, phasesFor, phasesOf, createdPlanFor } from './choose-plan.ts';
export type { CreatedFields } from './created.ts';
export { idOf, record, sobject } from './rows.ts';
export type { DmlRow, Entry, RowError, RowResult, SaveOptions, SaveRequest, Verb } from './types.ts';

/**
 * Saves rows as the org does and returns one result per row. Every object runs the standard plan: this is the one place a save plan
 * per object is chosen later (docs/explanation/design/saves.md). Under all or none a failed row throws the DmlException and nothing is saved (cases dml/011, 014).
 * An upsert saves its new rows as inserts first, then its existing rows as updates, each with its own trigger events (case triggers/016).
 */
export function save(ctx: NativeContext, { verb, rows, allOrNone, options, matchOn, entry }: SaveRequest): RowResult[] {
  if (verb === 'merge') throw new NotImplementedError('merge', ctx.loc);
  eventRefusal(ctx, { verb, rows, allOrNone, entry });
  // The save is one level deeper than the one running before anything is counted: past the trigger depth it is a Gap, not a DML statement.
  return nested(ctx, () => {
    const refused = checkCall(ctx, { verb, rows, allOrNone, options });
    if (refused) return refused;
    const match = verb === 'upsert' && matchOn ? matchRows(ctx, rows, matchOn) : undefined;
    if (match?.refused.size && allOrNone) {
      throw dmlException(ctx, verb, [...match.refused].map(([index, r]) => ({ ...r.errors[0]!, index, id: idOf(rows[index]!) })), rows);
    }
    const store = orgStore(ctx);
    if (chunksOf(rows) > MAX_CHUNKS) throw new ApexException('System.TypeException', 'Cannot have more than 10 chunks in a single operation. Please rearrange the data to reduce chunking.');
    // One clock for the whole operation, so every row gets the same timestamp.
    const now = datetimeValue(nowMs());
    const results: RowResult[] = rows.map((r, i) => match?.refused.get(i) ?? { id: match?.ids.get(i) ?? idOf(r), errors: [] });
    const kinds = kindsOf(verb, rows, match);
    const callStart = store.records.mark();
    try {
      for (const { kind, indices } of groupsOf(rows, kinds)) {
        saveAttempts(ctx, store, { verb, allOrNone, options, entry, now }, { kind, rows, indices, results }, callStart, { matched: match?.ids });
      }
    } catch (err) {
      // All or none undoes the chunks saved before the failing one, and their new records have no Id (case triggers/057).
      if (allOrNone) rows.forEach((r, i) => kinds[i] === 'insert' && sobject(r).fields.delete('id'));
      throw err;
    }
    if (verb === 'upsert') results.forEach((r, i) => (r.created ??= kinds[i] === 'insert'));
    return results;
  });
}
