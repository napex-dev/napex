// Order of execution: the one save entry. A caller passes the verb, the rows, all or none and the options; the module runs the standard plan on them and returns each row's result as plain data (docs/explanation/design/saves.md).

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, datetimeValue, nowMs, valuesOf, type ApexObject } from '@napex/apex-model';
import { undoPoint } from '../../records/index.ts';
import { saveAttempts } from './attempts.ts';
import { planFor } from './choose-plan.ts';
import type { SavePlan } from './save-plan.ts';
import { eventRefusal } from './event-refusal.ts';
import { checkCall, nested } from './once-per-call.ts';
import { idOf, sobject } from './rows.ts';
import { resolveParents } from './parent-references.ts';
import { matchRows } from './upsert-match.ts';
import { traceRefused } from './trace.ts';
import { dmlException } from './exception.ts';
import { batchesOf, groupsOf, kindsOf } from './partition.ts';
import type { RowResult, SaveRequest } from './types.ts';

export type PlannedRequest = SaveRequest & { plan?: (own: SavePlan) => SavePlan };

export const withoutDuplicateRules = (own: SavePlan): SavePlan => own.without(['duplicateRules'], { touches: [] });

function writesOneTwice(rows: readonly ApexObject[]): boolean {
  const written = new Map<string, string>();
  return rows.some((r) => {
    const id = idOf(r);
    if (id === null) return false;
    const values = valuesOf(r);
    const before = written.get(id);
    written.set(id, values);
    return before !== undefined && before !== values;
  });
}

function refuseTriggers(host: SaveHost, rows: readonly ApexObject[]): void {
  const { name } = sobject(rows[0]!).describe;
  if (!host.triggers.on(name, 'before update').length && !host.triggers.on(name, 'after update').length) return;
  throw new NotImplementedError(`triggers of a statement of a flow that writes one ${name} twice`, host.loc);
}

export function save(host: SaveHost, { verb, rows, allOrNone, options, matchOn, entry, ofFlow, asSObjects, single, uncounted, once, plan }: PlannedRequest): RowResult[] {
  if (verb === 'merge') throw new NotImplementedError('merge', host.loc);
  eventRefusal(host, { verb, rows, allOrNone, entry });
  return nested(host, () => {
    const refused = checkCall(host, { verb, rows, allOrNone, options, uncounted, single, asSObjects, ofFlow });
    if (refused) {
      refused.forEach((r, index) => r.errors.length && traceRefused(host, sobject(rows[index]!).describe.name, verb, 'before the save', index, r.errors));
      return refused;
    }
    const batches = entry === 'testData' ? [rows.map((_, i) => i)] : batchesOf(verb, rows, !!asSObjects);
    const twice = !!ofFlow && verb === 'update' && writesOneTwice(rows);
    if (twice) refuseTriggers(host, rows);
    const now = datetimeValue(nowMs());
    const results: RowResult[] = rows.map((r) => ({ id: idOf(r), errors: [] }));
    const withoutId = rows.filter((r) => idOf(r) === null);
    const callStart = undoPoint(host.run);
    const saveBatch = (batch: readonly number[]): void => {
      const upserted = () => batch.map((index) => ({ index, record: rows[index]!, kind: idOf(rows[index]!) ? ('update' as const) : matchOn ? ('upsert by key' as const) : ('insert' as const) }));
      const unfoundParents = verb === 'upsert' ? resolveParents(host, upserted()).refused : undefined;
      const match = verb === 'upsert' && matchOn ? matchRows(host, rows, batch, matchOn, unfoundParents) : undefined;
      for (const [index, r] of match?.refused ?? []) {
        traceRefused(host, sobject(rows[index]!).describe.name, verb, 'match', index, r.errors);
        results[index] = r;
      }
      const kinds = kindsOf(verb, rows, batch, match);
      for (const { kind, indices } of groupsOf(batch, kinds)) {
        const own = plan?.(planFor(host, sobject(rows[indices[0]!]!).describe.name, kind));
        saveAttempts(host, { verb, allOrNone, options, entry, ofFlow, now, unfoundParents, ...(twice && { writesOneTwice: true }) }, { kind, rows, indices, results }, { matched: match?.ids, once, plan: own });
      }
      if (verb === 'upsert') for (const i of batch) results[i]!.created ??= kinds.get(i) === 'insert' && !unfoundParents?.has(i);
    };
    try {
      batches.forEach(saveBatch);
      const failed = allOrNone ? results.flatMap(({ id, errors }, index) => errors.map((e) => ({ ...e, index, id: id ?? idOf(rows[index]!) }))) : [];
      if (failed.length) {
        callStart.refuse();
        throw dmlException(host.loc, verb, failed, rows);
      }
    } catch (err) {
      if (allOrNone) withoutId.forEach((r) => sobject(r).fields.delete('id'));
      throw err;
    }
    return results;
  });
}
