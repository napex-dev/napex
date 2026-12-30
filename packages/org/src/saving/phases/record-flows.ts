// Order of execution, phases before-save flows and after-save flows: the record-triggered flows of the object run through the Flow runner (#109, #110).

import { NotImplementedError, type ApexObject, type RecordFlow } from '@napex/apex-model';
import { inMode } from '../../access/index.ts';
import { failRows } from './flow-failures.ts';
import { savedByAnOuterSave } from '../order-of-execution/flow-recursion.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase, type TriggerOp } from '../order-of-execution/types.ts';

const EVENT: Partial<Record<TriggerOp, RecordFlow['on'][number]>> = { insert: 'insert', update: 'update', delete: 'delete' };

function flowsOf(at: Attempt, when: RecordFlow['phase'], rows: { kind: TriggerOp }[]): { event: RecordFlow['on'][number]; flows: RecordFlow[] } | undefined {
  const event = rows.length ? EVENT[rows[0]!.kind] : undefined;
  const flows = event ? (at.describe.recordFlows ?? []).filter((f) => f.phase === when && f.on.includes(event)) : [];
  return event && flows.length ? { event, flows } : undefined;
}

export const beforeSaveFlows: Phase = (at) => {
  const rows = liveRows(at);
  const running = flowsOf(at, 'before', rows);
  if (!running) return;
  const flows = at.host.flows;
  if (!flows) throw new NotImplementedError(`before-save flows of ${at.describe.name}`, at.host.loc);
  const opened = rows.filter((r) => r.kind === 'delete').map((r) => sobject(r.outgoing!));
  for (const s of opened) delete s.readOnly;
  try {
    const failures = inMode(at.host.run, 'system', () => flows.run({
      object: at.describe,
      phase: 'before',
      event: running.event,
      ...(at.writesOneTwice && { writesOneTwice: true }),
      flows: running.flows.map((f) => f.name),
      rows: rows.map((r) => ({ record: (r.kind === 'delete' ? r.outgoing : r.incoming)!, ...(r.kind === 'update' && { prior: r.outgoing! }) })),
    }));
    failRows(at, rows, failures);
  } finally {
    for (const s of opened) s.readOnly = true;
  }
};

function storedNow(at: Attempt, row: AttemptRow): ApexObject {
  const resaved = at.resaved?.has(row.savedAs!) ? at.store.records.get(row.savedAs!) : undefined;
  return resaved ? record(at.describe, resaved.fields, true) : row.stored!;
}

export const afterSaveFlows: Phase = (at) => {
  const saved = liveRows(at).filter((r) => r.savedAs);
  if (!flowsOf(at, 'after', saved)) return;
  const flows = at.host.flows;
  if (!flows) throw new NotImplementedError(`after-save flows of ${at.describe.name}`, at.host.loc);
  const savedOutside = savedByAnOuterSave(at.host, at);
  const rows = saved.filter((r) => r.kind === 'delete' || !savedOutside.has(r.savedAs!));
  const running = flowsOf(at, 'after', rows);
  if (!running) return;
  const failures = inMode(at.host.run, 'system', () => flows.run({
    object: at.describe,
    phase: 'after',
    event: running.event,
    ...(at.writesOneTwice && { writesOneTwice: true }),
    flows: running.flows.map((f) => f.name),
    rows: rows.map((r) => ({ record: storedNow(at, r), ...(r.kind === 'update' && { prior: r.outgoing! }) })),
  }));
  failRows(at, rows, failures);
};
