// Flow runner: running the record-triggered flows of one phase of a save, and which rows they fail.

import { copySObjectState, NotImplementedError, sobjectOf, type ApexObject, type NativeContext, type RecordFlowFailure, type RecordFlowRun } from '@napex/plugin-api';
import type { FlowRunner } from '../flow-runner.ts';
import { compiledFlow } from './compile.ts';
import type { Frame } from './compiled.ts';
import { recordFailure } from './fault.ts';
import { newFrame } from './frame.ts';
import { inRunOrder } from './order.ts';
import { advance } from './scheduler.ts';

/** A record of its own with the values of `record`. */
function withCopy(record: ApexObject): ApexObject {
  const state = sobjectOf(record);
  return state ? { ...record, fields: new Map(record.fields), native: copySObjectState(state, (v) => v) } : record;
}

/**
 * One flow at a time, an interview per row, the interviews of a flow in step. A row whose interview faulted with no fault
 * connector is failed with the org's status code and message for it (case dml/180), one a Custom Error refused with its messages;
 * an interview that has both has its fault only (case dml/364). A failed row still runs the flows after, and has the errors of
 * them all in the order the flows ran (case dml/366).
 */
export function runRecordFlows(fl: FlowRunner, ctx: NativeContext, run: RecordFlowRun): RecordFlowFailure[] {
  const defs = run.flows.map((name) => {
    const def = fl.flows.get(name.toLowerCase());
    if (!def) throw new NotImplementedError(`flow ${name}: the project's source has no active flow of this name`, ctx.loc);
    return def;
  });
  const failed = new Map<number, RecordFlowFailure>();
  for (const def of inRunOrder(defs)) {
    const flow = compiledFlow(fl, def);
    const rowOf = new Map<Frame, number>();
    run.rows.forEach((row, i) => {
      if (flow.entry && !flow.entry.admits(ctx, run.services, run.object, row)) return;
      // An after-save flow holds a copy of the stored record: its assignments to `$Record` are its own until an Update Records saves them (case dml/258). A flow for a delete may not write.
      const copy = run.phase === 'after' && run.event !== 'delete';
      const record = copy ? withCopy(row.record) : row.record;
      rowOf.set(newFrame(fl, ctx, flow, { record, prior: row.prior, recordWritable: run.phase === 'before' || copy, recordIsCopy: copy, services: run.services }), i);
    });
    if (!rowOf.size) continue;
    const faults = new Map(advance([...rowOf.keys()], flow).map(({ frame, fault }) => [frame, fault]));
    for (const [frame, row] of rowOf) {
      const fault = faults.get(frame);
      const errors = fault ? [{ ...recordFailure(def.label ?? def.name, fault), fields: [] }] : [...(frame.customErrors?.values() ?? [])];
      if (errors.length) failed.set(row, { row, errors: [...(failed.get(row)?.errors ?? []), ...errors] });
    }
  }
  return [...failed.values()].sort((a, b) => a.row - b.row);
}
