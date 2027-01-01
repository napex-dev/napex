// Order of execution: the one save entry. A caller passes the verb, the rows, all or none and the options; the module runs the standard plan on them and returns each row's result as plain data (docs/explanation/design/saves.md).

import type { SaveHost } from '../save-host.ts';
import { ApexException, NotImplementedError, datetimeValue, nowMs, valuesOf, type ApexObject } from '@napex/apex-model';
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
import { MAX_CHUNKS, chunksOf, groupsOf, kindsOf } from './partition.ts';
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

export function save(host: SaveHost, { verb, rows, allOrNone, options, matchOn, entry, ofFlow, uncounted, once, plan }: PlannedRequest): RowResult[] {
  if (verb === 'merge') throw new NotImplementedError('merge', host.loc);
  eventRefusal(host, { verb, rows, allOrNone, entry });
  return nested(host, () => {
    const refused = checkCall(host, { verb, rows, allOrNone, options, uncounted });
    if (refused) {
      refused.forEach((r, index) => r.errors.length && traceRefused(host, sobject(rows[index]!).describe.name, verb, 'before the save', index, r.errors));
      return refused;
    }
    const upserted = rows.map((record, index) => ({ index, record, kind: idOf(record) ? ('update' as const) : matchOn ? ('upsert by key' as const) : ('insert' as const) }));
    const unfoundParents = verb === 'upsert' ? resolveParents(host, upserted).refused : undefined;
    const match = verb === 'upsert' && matchOn ? matchRows(host, rows, matchOn, unfoundParents) : undefined;
    for (const [index, r] of match?.refused ?? []) traceRefused(host, sobject(rows[index]!).describe.name, verb, 'match', index, r.errors);
    if (match?.refused.size && allOrNone) {
      throw dmlException(host.loc, verb, [...match.refused].map(([index, r]) => ({ ...r.errors[0]!, index, id: idOf(rows[index]!) })), rows);
    }
    if (chunksOf(rows) > MAX_CHUNKS) throw new ApexException('System.TypeException', 'Cannot have more than 10 chunks in a single operation. Please rearrange the data to reduce chunking.');
    const now = datetimeValue(nowMs());
    const results: RowResult[] = rows.map((r, i) => match?.refused.get(i) ?? { id: match?.ids.get(i) ?? idOf(r), errors: [] });
    const kinds = kindsOf(verb, rows, match);
    const unsaved = rows.filter((r, i) => kinds[i] === 'insert' && idOf(r) === null);
    const call = undoPoint(host.run);
    try {
      const twice = !!ofFlow && verb === 'update' && writesOneTwice(rows);
      if (twice) refuseTriggers(host, rows);
      for (const { kind, indices } of groupsOf(rows, kinds)) {
        const own = plan?.(planFor(host, sobject(rows[indices[0]!]!).describe.name, kind));
        saveAttempts(host, { verb, allOrNone, options, entry, ofFlow, now, unfoundParents, ...(twice && { writesOneTwice: true }) }, { kind, rows, indices, results }, { call, matched: match?.ids, once, plan: own });
      }
    } catch (err) {
      if (allOrNone) unsaved.forEach((r) => sobject(r).fields.delete('id'));
      throw err;
    }
    if (verb === 'upsert') results.forEach((r, i) => (r.created ??= kinds[i] === 'insert' && !unfoundParents?.has(i)));
    return results;
  });
}
