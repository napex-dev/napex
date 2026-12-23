// Order of execution, save attempts: running the plan on rows of one kind, undoing an attempt that has a failed row, trying again without it, and all or none.

import { NotImplementedError, findField, setField, string, type ApexObject, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { parentSaveErrors, platformRollupFields, releasingRollups, type ChildChange } from '../parent-save.ts';
import type { Mark, OrgStore } from '../org-store.ts';
import { dmlException } from './exception.ts';
import { nested } from './once-per-call.ts';
import { phasesFor, phasesOf } from './choose-plan.ts';
import { saveCreated } from './created.ts';
import { flowRunMark, releaseFlowRuns } from './flow-recursion.ts';
import type { SavePlan } from './save-plan.ts';
import { runPlan } from './plan.ts';
import { saveRefire } from './workflow/refire.ts';
import type { StoredFields } from './stored-row.ts';
import { idOf, record, sobject } from './rows.ts';
import { enqueued } from '../event-bus.ts';
import { markJobs } from '../async.ts';
import type { Attempt, RowError, RowKind, RowResult, SaveCall } from './types.ts';

/** The rows one run of attempts saves: their kind, the caller's whole list, which of it this run takes, and the results it fills in. */
export interface AttemptWork {
  kind: RowKind;
  rows: ApexObject[];
  indices: number[];
  results: RowResult[];
}

/** What links a run of attempts to a larger one: the store before a child's DML (a parent save), and the Ids an upsert's match field found by row index. */
export interface AttemptLink {
  parentBaseline?: Mark;
  matched?: Map<number, string>;
  /** A record the platform creates is saved by the plan of its own (created.ts); without one the plan is chosen by the rows' object and kind. */
  plan?: SavePlan;
  /** The fields a record had before the save a workflow field update runs in, by Id: what the update triggers' Trigger.old shows (workflow/refire.ts). */
  priorFields?: ReadonlyMap<string, StoredFields>;
}

/**
 * Saves rows of one kind, filling in their results. When a row fails, the org rolls the attempt back and, if not all or
 * none, tries again with the rows that did not fail: triggers run again (cases triggers/007, 008). A row the platform
 * refuses before any trigger runs does not undo the attempt. All or none throws, with the org as it was at `callStart`.
 * Three marks of the store are in play: `callStart` is before the whole call (all or none throws back to it), the attempt's own
 * start is taken here (a failed attempt rolls back to it), and `link.parentBaseline` is set for a parent save: the store before the child's DML.
 */
export function saveAttempts(ctx: NativeContext, store: OrgStore, call: SaveCall, work: AttemptWork, callStart: Mark, link: AttemptLink = {}): void {
  const { verb, allOrNone } = call;
  const { kind, rows, indices, results } = work;
  const { parentBaseline, matched, plan, priorFields } = link;
  // A failed insert has no Id; a failed update, delete or undelete reports the Id of the record it was for (cases json/033, dml/265).
  const fail = (i: number, errors: RowError[]) => (results[i] = { id: kind === 'insert' ? null : (matched?.get(i) ?? idOf(rows[i]!)), errors });
  const flowRuns = flowRunMark(ctx);
  const throwFailed = () => {
    store.records.rollback(callStart);
    releaseFlowRuns(ctx, flowRuns);
    undoJobs();
    const failed = results.flatMap((res, index) => res.errors.slice(0, 1).map((e) => ({ ...e, index, id: matched?.get(index) ?? idOf(rows[index]!) })));
    throw dmlException(ctx, verb, failed, rows);
  };
  const attemptStart = store.records.mark();
  let undoJobs = markJobs(ctx);
  const describe = sobject(rows[indices[0]!]!).describe;
  // The save entry: the plan of this object and kind, chosen once for the call's rows (a plan is per object and verb, never per row).
  const { phases, settings } = plan ? phasesOf(ctx, plan) : phasesFor(ctx, describe.name, kind);
  let active = indices;
  for (let attempt = 1; active.length; attempt++) {
    const at: Attempt = {
      ...call,
      ctx,
      store,
      describe,
      settings,
      attemptStart,
      parentBaseline,
      rows: active.map((index) => ({ index, record: rows[index]!, id: matched?.get(index) ?? idOf(rows[index]!), kind })),
      errors: new Map(),
      refused: new Set(),
      sameCall: new Set(),
      stop: false,
      saveParents: (changes) => parentErrors(ctx, store, describe, changes, parentBaseline ?? attemptStart, call.now),
      priorFields,
      saveRefire: (records, priors) => saveRefire(ctx, store, call, saveAttempts, records, priors),
      saveCreated: (by, object, createdKind, records) => saveCreated(ctx, store, call.now, saveAttempts, by, object, createdKind, records),
    };
    runPlan(at, phases);
    const undone = [...at.errors.keys()].filter((i) => !at.refused.has(i));
    if (at.stop || !undone.length) {
      for (const [i, e] of at.errors) fail(i, e);
      if (at.stop) throwFailed();
      for (const row of at.rows.filter((r) => !at.errors.has(r.index))) {
        if (row.published) {
          results[row.index] = { id: row.published, errors: [enqueued()], success: true };
          continue;
        }
        // The caller's record gets its Id after the save: a new row's, or the stored row an upsert matched.
        const saved = row.kind === 'insert' ? row.savedAs! : row.id;
        if (row.kind === 'insert' || row.id !== idOf(row.record)) setField(sobject(row.record), findField(describe, 'Id')!, string(saved!));
        results[row.index] = { id: saved, errors: [] };
      }
      return;
    }
    store.records.rollback(attemptStart);
    releaseFlowRuns(ctx, flowRuns);
    undoJobs();
    undoJobs = markJobs(ctx);
    for (const [i, e] of at.errors) fail(i, e);
    if (allOrNone) throwFailed();
    active = active.filter((i) => !at.errors.has(i));
    if (attempt === 3 && active.length) throw new NotImplementedError('a partial DML whose rows fail a third time', ctx.loc);
  }
}

/**
 * Saves the parents a child's DML touched (parent-save.ts): an update of each with no fields of its own, as a save
 * attempt that is not all or none, so a parent that is refused leaves the others saved. `baseline` is the store
 * before the child's DML: what the parents' roll-ups were. Internal to the module and to an undelete (#67).
 */
export const parentErrors = (ctx: NativeContext, store: OrgStore, d: SObjectDescribe, changes: ChildChange[], baseline: Mark, now: Value): Map<number, RowError[]> =>
  parentSaveErrors(ctx, store, d, changes, baseline, (parent, ids) => saveParents(ctx, store, parent, ids, d, baseline, now));

function saveParents(ctx: NativeContext, store: OrgStore, d: SObjectDescribe, ids: string[], child: SObjectDescribe, baseline: Mark, now: Value): Map<string, RowError[]> {
  // The fields the platform keeps as roll-ups of this child (Opportunity.Amount) go on the parent's update, so its triggers and checks see them.
  const rows = ids.map((id) => record(d, new Map([['id', { name: findField(d, 'Id')!.name, value: string(id) }], ...platformRollupFields(ctx, d, id, child)])));
  const results: RowResult[] = rows.map(() => ({ id: null, errors: [] }));
  const work: AttemptWork = { kind: 'update', rows, indices: rows.map((_, i) => i), results };
  // A parent save is a save one level deeper: its triggers run inside it (docs/explanation/design/saves.md, story 18).
  nested(ctx, () => releasingRollups(store, () => saveAttempts(ctx, store, { verb: 'update', allOrNone: false, now }, work, store.records.mark(), { parentBaseline: baseline })));
  return new Map(ids.flatMap((id, i): [string, RowError[]][] => (results[i]!.errors.length ? [[id, results[i]!.errors]] : [])));
}
