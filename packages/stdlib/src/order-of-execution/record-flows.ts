// Order of execution, phases before-save flows and after-save flows: the record-triggered flows of the object run through the Flow runner (#109, #110).

import { NotImplementedError, type RecordFlow } from '@napex/plugin-api';
import { inSystemMode } from '../access-mode.ts';
import { flowServices as services } from '../flow-services.ts';
import { fillInsertDefaults } from './default-fields.ts';
import { failRows } from './flow-failures.ts';
import { claimFlowRuns } from './flow-recursion.ts';
import { sobject } from './rows.ts';
import { makeCopies } from './trigger-copies.ts';
import { liveRows, type Attempt, type Phase, type RowKind } from './types.ts';

const EVENT: Partial<Record<RowKind, RecordFlow['on'][number]>> = { insert: 'insert', update: 'update', delete: 'delete' };

/**
 * The active flows of the phase that run on the kind of save the rows have, in the order they run. The rows of an attempt all have one
 * kind: `groupsOf` (partition.ts) splits a call's rows by kind and object (an upsert's rows into inserts and updates), and each group is
 * its own attempt, so the first row's kind is every row's.
 */
function flowsOf(at: Attempt, when: RecordFlow['phase'], rows: { kind: RowKind }[]): { event: RecordFlow['on'][number]; flows: RecordFlow[] } | undefined {
  const event = rows.length ? EVENT[rows[0]!.kind] : undefined;
  const flows = event ? (at.describe.recordFlows ?? []).filter((f) => f.phase === when && f.on.includes(event)) : [];
  return event && flows.length ? { event, flows } : undefined;
}

/**
 * Before-save flows run before the before triggers, on the trigger copies: what they write to `$Record` is what is saved,
 * and costs no DML statement. A save without a Flow runner (a run given no flows) stops with a Gap. An object without such a
 * flow, and a kind of save no flow runs on, do nothing. Before-delete flows run here too, on the row being deleted.
 */
export const beforeSaveFlows: Phase = (at) => {
  const rows = liveRows(at);
  const running = flowsOf(at, 'before', rows);
  if (!running) return;
  const runner = at.ctx.flowRunner();
  if (!runner) throw new NotImplementedError(`before-save flows of ${at.describe.name}`, at.ctx.loc);
  makeCopies(at, rows);
  // `$Record.Owner:User.Email` reads the owner of a new record (case triggers/053).
  fillInsertDefaults(at, rows);
  // A before-delete flow may write to `$Record`, and the before-delete triggers see what it wrote in Trigger.old (case triggers/044): the read-only copy opens for the flows.
  const opened = rows.filter((r) => r.kind === 'delete').map((r) => sobject(r.outgoing!));
  for (const s of opened) delete s.readOnly;
  try {
    // A record-triggered flow runs in system mode: it checks none of the running user's permissions (docs/explanation/design/access.md).
    const failures = inSystemMode(at.ctx, () => runner.runRecordFlows(at.ctx, {
      services,
      object: at.describe,
      phase: 'before',
      event: running.event,
      flows: running.flows.map((f) => f.name),
      rows: rows.map((r) => ({ record: (r.kind === 'delete' ? r.outgoing : r.incoming)!, ...(r.kind === 'update' && { prior: r.outgoing! }) })),
    }));
    failRows(at, rows, failures);
  } finally {
    for (const s of opened) s.readOnly = true;
  }
};

/**
 * After-save flows run after the after triggers, on the rows as stored (read-only `$Record`; `$Record__Prior` is the row before an update).
 * Their DML is a save of its own, through the one save entry. A save without a Flow runner stops with a Gap.
 */
export const afterSaveFlows: Phase = (at) => {
  const saved = liveRows(at).filter((r) => r.savedAs);
  if (!flowsOf(at, 'after', saved)) return;
  const runner = at.ctx.flowRunner();
  if (!runner) throw new NotImplementedError(`after-save flows of ${at.describe.name}`, at.ctx.loc);
  // Records whose after-save flows already ran in this statement's cascade do not run them again (flow-recursion.ts); a delete has no such rule recorded.
  const fresh = new Set(claimFlowRuns(at.ctx, saved.filter((r) => r.kind !== 'delete').map((r) => r.savedAs!)));
  const rows = saved.filter((r) => r.kind === 'delete' || fresh.has(r.savedAs!));
  const running = flowsOf(at, 'after', rows);
  if (!running) return;
  const failures = inSystemMode(at.ctx, () => runner.runRecordFlows(at.ctx, {
    services,
    object: at.describe,
    phase: 'after',
    event: running.event,
    flows: running.flows.map((f) => f.name),
    rows: rows.map((r) => ({ record: r.stored!, ...(r.kind === 'update' && { prior: r.outgoing! }) })),
  }));
  failRows(at, rows, failures);
};
