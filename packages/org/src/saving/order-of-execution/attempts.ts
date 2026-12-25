// Order of execution, save attempts: running the plan on rows of one kind, undoing an attempt that has a failed row, trying again without it, and all or none.

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, findField, setField, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import { parentSaveErrors, platformRollupFields, releasingRollups } from '../parents/parent-rollups.ts';
import type { Mark } from '../../records/index.ts';
import { traceSave } from './trace.ts';
import { dmlException } from './exception.ts';
import { nested } from './once-per-call.ts';
import { phasesFor, phasesOf } from './choose-plan.ts';
import { saveCreated } from './created.ts';
import type { AttemptLink, AttemptWork } from './attempt-work.ts';
import { runPlan } from '../phases/index.ts';
import { whileSaving } from './flow-recursion.ts';
import { saveRefire } from './refire.ts';
import { idOf, record, sobject } from './rows.ts';
import { enqueued } from '../platform-events/event-bus.ts';
import { undoPoint } from '../../records/index.ts';
import type { Attempt, ChildChange, RowError, RowResult, SaveCall } from './types.ts';

export function saveAttempts(host: SaveHost, call: SaveCall, work: AttemptWork, link: AttemptLink = {}): void {
  const { store } = host.run;
  const { verb, allOrNone } = call;
  const { kind, rows, indices, results } = work;
  const { parentBaseline, matched, plan, priorFields, once } = link;
  const fail = (i: number, errors: RowError[]) => (results[i] = { id: kind === 'insert' ? null : (matched?.get(i) ?? idOf(rows[i]!)), errors });
  let attemptPoint = undoPoint(host.run);
  const callStart = link.call ?? attemptPoint;
  const throwFailed = () => {
    callStart.refuse();
    const failed = results.flatMap((res, index) => res.errors.slice(0, 1).map((e) => ({ ...e, index, id: matched?.get(index) ?? idOf(rows[index]!) })));
    throw dmlException(host.loc, verb, failed, rows);
  };
  const describe = sobject(rows[indices[0]!]!).describe;
  const { phases, settings } = plan ? phasesOf(host, plan) : phasesFor(host, describe.name, kind);
  let active = indices;
  for (let attempt = 1; active.length; attempt++) {
    const at: Attempt = {
      ...call,
      host,
      store,
      describe,
      settings,
      attemptStart: attemptPoint.records,
      parentBaseline,
      rows: active.map((index) => ({ index, record: rows[index]!, id: matched?.get(index) ?? idOf(rows[index]!), kind })),
      errors: new Map(),
      refused: new Set(),
      sameCall: new Set(),
      stop: false,
      saveParents: (changes) => parentErrors(host, describe, changes, parentBaseline ?? attemptPoint.records, call.now),
      priorFields,
      saveRefire: (records, priors) => saveRefire(host, call, saveAttempts, records, priors),
      saveCreated: (by, object, createdKind, records) => saveCreated(host, call.now, saveAttempts, by, object, createdKind, records),
    };
    if (attempt > 1) traceSave(host, describe.name, kind, `attempt ${attempt}, without the refused rows`);
    whileSaving(host, at, () => runPlan(at, phases));
    const undone = [...at.errors.keys()].filter((i) => !at.refused.has(i));
    if (at.stop || !undone.length) {
      for (const [i, e] of at.errors) fail(i, e);
      if (at.stop || (allOrNone && at.errors.size)) throwFailed();
      for (const row of at.rows.filter((r) => !at.errors.has(r.index))) {
        if (row.published) {
          results[row.index] = { id: row.published, errors: [enqueued()], success: true };
          continue;
        }
        const saved = row.kind === 'insert' ? row.savedAs! : row.id;
        if (row.kind === 'insert' || row.id !== idOf(row.record)) setField(sobject(row.record), findField(describe, 'Id')!, string(saved!));
        results[row.index] = { id: saved, errors: [] };
      }
      return;
    }
    attemptPoint.refuse();
    attemptPoint = undoPoint(host.run);
    for (const [i, e] of at.errors) fail(i, e);
    if (allOrNone) throwFailed();
    if (once) return;
    active = active.filter((i) => !at.errors.has(i));
    if (attempt === 3 && active.length) throw new NotImplementedError('a partial DML whose rows fail a third time', host.loc);
  }
}

const parentErrors = (host: SaveHost, d: SObjectDescribe, changes: ChildChange[], baseline: Mark, now: Value): Map<number, RowError[]> =>
  parentSaveErrors(host, d, changes, baseline, (parent, ids) => saveParents(host, parent, ids, d, baseline, now));

function saveParents(host: SaveHost, d: SObjectDescribe, ids: string[], child: SObjectDescribe, baseline: Mark, now: Value): Map<string, RowError[]> {
  const rows = ids.map((id) => record(d, new Map([['id', { name: findField(d, 'Id')!.name, value: string(id) }], ...platformRollupFields(host, d, id, child)])));
  const results: RowResult[] = rows.map(() => ({ id: null, errors: [] }));
  const work: AttemptWork = { kind: 'update', rows, indices: rows.map((_, i) => i), results };
  nested(host, () => releasingRollups(host.run, () => saveAttempts(host, { verb: 'update', allOrNone: false, now }, work, { parentBaseline: baseline })));
  return new Map(ids.flatMap((id, i): [string, RowError[]][] => (results[i]!.errors.length ? [[id, results[i]!.errors]] : [])));
}
